## وثائق Backend — مشروع متجر إلكتروني (Phone Accessories)

ملف README هذا موجّه لفريق الواجهة (Frontend) ليتمكنوا من ربط واجهاتهم بالـ API بسرعة.

محتويات الوثيقة:
- متطلبات التشغيل
- إعداد البيئة وتشغيل الخادم
- المتغيرات البيئية (`.env`)
- مصفوفة النماذج (Models) الأساسية
- نقاط النهاية الرئيسية (Endpoints) مع أمثلة
- المصادقة والتراخيص (Auth)
- رفع الصور (Cloudinary) / تنسيقات الصورة
- تنسيقات الخطأ والاستجابة
- سلوكيات هامة (transactions، stock checks)
- أدوات مساعدة للمطورين (OpenAPI، Postman، seed)
- أمن واحتياطات إنتاجية
- خطوات مقترحة للواجهة

---

## المتطلبات
- Node.js 18+ أو ما يعادله
- MongoDB (محلي أو سحابي)

## إعداد وتشغيل (Quick start)
1. انسخ الملف `.env.example` إلى `.env` واملأ القيم المطلوبة.

```powershell
Copy-Item .env.example .env
notepad .\.env
```

2. ثبّت الحزم:

```powershell
npm install
```

3. شغّل السيرفر:

```powershell
npm run dev
# أو
node index.js
```

إذا ظهر خطأ بخصوص موديول مفقود بعد التعديلات، شغّل `npm install` مرة أخرى ثم أعد التشغيل.

## المتغيرات البيئية المهمة (`.env`)
- `MONGO_URI` — سلسلة اتصال Mongo كاملة (مفضّل)
- `APP_SECRET` — سِر JWT (اختَر قيمة طويلة وعشوائية)
- `PORT` — منفذ الخادم (مثال: 3000)
- `PROTOCOL`, `HOST` — لبناء روابط الصور المحلية (عادة http, localhost)
- `ADMIN_SECRET` — مفتاح مؤقت لتعيين مشرف (تجنّب استخدامه في الإنتاج بدون حماية)
- Mail (لإعادة تعيين كلمة المرور): `MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS, MAIL_FROM`
- Cloudinary (لرفع الصور): `CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET`

راجع `.env.example` في الجذر للحصول على القيم الافتراضية وأمثلة.

## النماذج (Models) الأساسية
- `User` — الحقول المهمة: `email` (unique), `password` (hashed), `role` (`user`/`admin`), `resetPasswordToken`, `resetPasswordExpires`.
- `Product` — `name`, `description`, `price`, `quantity`, `category`, `image` (URL), `imagePublicId` (Cloudinary), `colors`, `sizes`.
- `Cart` — كل مستخدم يملك سلة تحتوي `items: [{ product, quantity }]`.
- `Order` — snapshot للعناصر عند الشراء: `items` (يتضمن name & price snapshot)، `total`, `address`, `paymentMethod`, `status`.
- `InventoryAdjustment` — سجل تغيّر المخزون: `product`, `change`, `reason` (`checkout`/`order_created`..), `order`, `previousQuantity`, `newQuantity`, `createdBy`.

## نقاط النهاية (Endpoints) — ملخّص للواجهة
ملاحظة: كل المسارات تبدأ من `BASE_URL` (مثال: `http://localhost:3000`).

المصادقة
- POST /register
  - Body (JSON): { name?, email, password }
  - Response: 201 { id, email, token }
- POST /login
  - Body: { email, password }
  - Response: 200 { token }

استرجاع كلمة المرور
- POST /forgot-password
  - Body: { email }
  - Behaviour: يولّد توكين ويخزّنه في المستخدم مع expiry ويُرسل رابط عبر البريد (أو يسجّل الرابط في الـ logs في بيئة التطوير)
- POST /reset-password
  - Body: { token, password }
  - Response: 200 on success

المنتجات
- GET /products
  - Query params متاحة: `category`, `name` (بحث نصّي بسيط), `sortBy`, `sortDirection`, (مستقبلاً pagination: page, limit)
  - Response: 200 [{ id, name, image, description, price, quantity, category, colors, sizes }]
- GET /product/:id
  - Response: 200 { product }
- POST /products (admin / auth required)
  - multipart/form-data: حقل `image` لملف الصورة + بقية الحقول في body
  - الآن: الصورة تُرفع إلى Cloudinary (env: CLOUDINARY_*). Response يعيد المنتج مع `image` كـ URL
- PUT /product/:id (admin / auth)
  - مُمكن رفع صورة جديدة (ستُحذف الصورة القديمة في Cloudinary إذا وُجد `imagePublicId`)
- DELETE /product/:id (admin / auth)

السلة (Cart)
- GET /cart — احصل على السلة الحالية وملخّص (subtotal)
- POST /cart — إضافة عنصر: { product, quantity }
- PUT /cart/:productId — تعديل كمية عنصر
- DELETE /cart/:productId — حذف عنصر
- DELETE /cart — تفريغ السلة
- POST /cart/checkout — يقوم بالتحقّق من المخزون، إنشاء الطلب، تخفيض الكمية، وتوليد سجلات InventoryAdjustment (محمية بالمصادقة)

الطلبات (Orders)
- POST /orders — إنشاء طلب (يمكن استخدامه بدلاً من checkout) — يتضمن فحص المخزون. يتطلب مصادقة.
- GET /orders — الحصول على طلبات المستخدم
- GET /orders/:id — تفاصيل الطلب (يجب أن يكون المجيب مالك الطلب أو admin)
- PUT /orders/:id/status — تغيير حالة الطلب (admin only)

إدارة مؤقتة
- POST /admin/make-admin — (مؤقت) تروّج مستخدماً إلى admin عبر مفتاح `ADMIN_SECRET`. لا تستخدم في الإنتاج بدون حماية.

## المصادقة وكيف يربط الـ Frontend
- يستخدم النظام JWT: بعد تسجيل الدخول ستتلقّى `token` تضعه في Authorization header لكل طلب محمي:

  Authorization: Bearer <TOKEN>

- توكن الوصول له صلاحية محددة (راجع ملف الكود لتحديد فترة الانتهاء). حافظوا عليه في الواجهة (localStorage أو cookie httpOnly حسب تفضيل الأمان). إذا استخدمت cookie httpOnly ستحتاج endpoint لتخزينه/إزالته.

## رفع الصور
- عند رفع صورة منتج، الـ Frontend يجب أن يرسل `multipart/form-data` مع حقل اسم `image` وحقول المنتج كـ form fields.
- بعد الرفع، الـ backend يرجع Product حيث `image` هو URL كامل إذا تم رفعه إلى Cloudinary.

## صيغة الأخطاء (Error format)
- الأخطاء ترجع عادة JSON مع حقل `message`، وممكن أن تعطي status code 4xx أو 5xx.
- مثال خطأ فحص مخزون: 422 { message: 'Insufficient stock for product <id>' }

## سلوكيات مهمّة للفريق الأمامي
- التحقق من الكمية في الواجهة مهم لتجربة المستخدم، لكن لا تعتمد فقط على التحقق في الواجهة — يجب الاعتماد على رسائل الخطأ من الـ API لأنّ التحقق النهائي يتم على الخادم (transactional).
- عند تنفيذ عمليات دفع/checkout، تعامَل مع حالات الفشل (مثلاً: خطأ 422 أو 400) وعرّض رسالة واضحة للمستخدم واسمح له بتحديث السلة أو إعادة المحاولة.
- الصورة قد تكون URL خارجي (Cloudinary). لا تفترض مسار محلي.

## تناسقية المخزون (Concurrency)
- العمليات الحرِجة المتعلقة بالمخزون (إنشاء طلب/checkout) الآن تعمل داخل معاملات MongoDB.
  هذا يقلّل فرص السباقات (race conditions) عند ضغط مستخدمين متزامنين.
- ملاحظة: إذا كنت ستشغّل على ReplicaSet / Atlas فتأكد أن الاتصال يستخدم replica set ويدعم transactions (MongoDB transactions تتطلّب replica set أو Atlas).

## أدوات للمطورين
- OpenAPI spec موجود (openapi.yaml) — استخدمه لتوليد الـ API client أو لتضمين المستندات في واجهة مطورين.
- Postman collection و environment موجودان في المشروع — استيرادهما للفريق الأمامي لتجارب سريعة.
- سكريبت إدخال بيانات تجريبية: `scripts/seed.js` — شغّلها عبر:

```powershell
npm run seed
```

## التحقق المحلي والنصائح لتشغيل الواجهة أثناء التطوير
1. شغّل الـ backend محلياً واحتفظ بقاعدة بيانات اختبارية.
2. على الواجهة ضَع عنوان الـ API في متغير بيئي مثل `VITE_API_URL` أو `REACT_APP_API_URL`.
3. تأكد أن CORS مفعل (index.js يقدّم CORS عادةً). إذا ظهرت أخطاء CORS أضف origin dev frontend `http://localhost:5173` أو المنفذ الذي تستخدمه.

## أمن ونصائح إنتاجية
- أزل endpoint `POST /admin/make-admin` أو احمه بصورة قوية قبل النشر.
- استخدم refresh tokens أو صلاحيات أقصر للتوكين في الإنتاج إن لزم.
- فعّل logging persistent (Winston/Pino) وإرسال الأخطاء إلى Sentry في الإنتاج.
- امنع رسائل الأخطاء التفصيلية للمستخدم النهائي، وسجّل التفاصيل في لوج آمن.

## استراتيجية التطوير الأمامية (توصية سريعة)
- مكدّس مقترح: React + Vite + React Router + Axios
- إدارة حالة السلة: بسيط عبر Context أو Zustand (ليس ضرورياً Redux للمشروع الصغير).
- صفحة رئيسية: قائمة المنتجات مع بحث نصي وفلاتر category و pagination لاحقاً.
- صفحة منتج: تفاصيل + اختيار quantity + إضافة للسلة.
- صفحة سلة: عرض العناصر + ملخّص (subtotal) + زر checkout.
- صفحة تسجيل/دخول: تخزين JWT وإرساله في Authorization header.

## اختبارات وملاحظات نهائية
- من المستحسن كتابة اختبارات تكاملية تغطي سيناريوهات المخزون المتزامن (checkout متزامن) لضمان سلامة المعاملات.
- إذا رغبت أستطيع أنشئ scaffold لـ frontend (React + Vite) وأربطه بسرعة مع الـ API وأقدّم صفحات أساسية ضمن مجلد `frontend/` في نفس workspace.

---

إذا تريد، أضع أدلة Postman جاهزة/نموذجية ضمن مجلد `docs/` أو أبدأ بعمل scaffold للواجهة — أخبرني أي خيار تفضّل الآن (scaffold React سريع أم توجيهات فقط للفريق). 

*** تم تجهيز التوثيق الأولي لفريق الواجهة. ***
# Backend for E-commerce (Phone Accessories)

Minimal backend for an e-commerce store. Provides authentication, product CRUD, orders and basic admin tools.

Requirements
- Node.js 18+
- MongoDB

Quick start
1. Copy `.env.example` to `.env` and fill values (especially `MONGO_URI`, `APP_SECRET`, and SMTP credentials if you want password reset emails):

```powershell
Copy-Item .env.example .env
notepad .\.env
```

2. Install dependencies:

```powershell
npm install
```

3. Run the server:

```powershell
npm run dev
# or
node index.js
```

Endpoints (important)
- POST /register - register a new user
- POST /login - login and receive JWT
- POST /forgot-password - request a password reset link (requires MAIL_ configured to send emails)
- POST /reset-password - reset password using the token
- GET /products, POST /products, etc.
- POST /orders - create order (authenticated)

Admin
- A temporary endpoint exists to promote a user to admin: POST /admin/make-admin protected by `ADMIN_SECRET` in env. In production, remove or secure this method.

Notes
- Images are stored in `public` currently (dev). For production, move to Cloudinary or S3; there's a TODO to migrate.
- Don't commit `.env` to git. `.env.example` documents required variables.

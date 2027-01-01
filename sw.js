/* sw.js — مُهر (MOHR) · v167.313
   نقش: نگه‌داشتن یک نسخه‌ی محلی از برنامه روی هر دستگاه تا بارگذاری آنی باشد
   و با قطع اینترنت هم صفحه باز شود (ریشه‌حل مشکل دانلود ۲.۸ مگابایتی روی وای‌فای کارخانه).
   راهبرد: «اول کش، به‌روزرسانی در پس‌زمینه» فقط برای خود برنامه و قلم‌ها.
   درخواست‌های سرور (Supabase و سرویس داده) هرگز کش نمی‌شوند؛ صف آفلاین خود برنامه مسئول آنهاست.
   به‌روزرسانی: نسخه‌ی تازه در پس‌زمینه دانلود می‌شود و از بازکردن بعدی صفحه فعال است.

   اصلاح‌های v167.313 (بر اساس ممیزی بیرونی — موارد ۱ تا ۴):
   ۱) پس از فعال‌شدن، همان لحظه نسخه‌ی اولیه در کش گذاشته می‌شود؛
      یعنی «یک بار باز کردن با اینترنت» واقعاً برای همیشه کافی است (قبلاً دو بار لازم بود).
   ۲) به‌روزرسانی پس‌زمینه با event.waitUntil محافظت می‌شود تا مرورگر
      پیش از پایان دانلود و ذخیره، کارگر را متوقف نکند.
   ۳) هنگام پاک‌سازی، فقط کش‌هایی که پیشوند «mohr-» دارند حذف می‌شوند؛
      کش برنامه‌های دیگرِ همان دامنه (مخزن‌های دیگر گیت‌هاب) دست نمی‌خورد.
   ۴) اگر ذخیره در کش شکست بخورد، پاسخ موفق شبکه بی‌اثر نمی‌شود و همان‌طور به کاربر می‌رسد. */

var CACHE = "mohr-v167.313";
var FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  /* ذخیره‌ی نسخه‌ی اولیه: نشانی ریشه و index.html (شکست هر کدام بی‌صدا نادیده گرفته می‌شود؛
     پر کردن کش در بازدید بعدی هم توسط رویداد fetch انجام می‌شود) */
  var prime = caches.open(CACHE).then(function (c) {
    var urls = [
      self.registration.scope,
      new URL("index.html", self.registration.scope).href,
    ];
    return Promise.all(
      urls.map(function (u) {
        return c
          .add(new Request(u, { cache: "reload" }))
          .catch(function () {});
      }),
    );
  });
  e.waitUntil(
    caches
      .keys()
      .then(function (ks) {
        return Promise.all(
          ks
            .filter(function (k) {
              /* فقط کش‌های خودِ مُهر (نسخه‌های قدیمی خودمان) — نه هر کشی روی این دامنه */
              return k.indexOf("mohr-") === 0 && k !== CACHE;
            })
            .map(function (k) {
              return caches.delete(k);
            }),
        );
      })
      .then(function () {
        return self.clients.claim();
      })
      .then(function () {
        return prime;
      }),
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var o = new URL(req.url).origin;
  var isNav = req.mode === "navigate";
  var isFont = FONTS.indexOf(o) !== -1;
  /* فقط ناوبریِ خود برنامه و قلم‌ها کش می‌شود؛ هر چیز دیگری (API، Supabase و …) دست‌نخورده می‌ماند */
  if (!isNav && !isFont) return;
  if (isNav && o !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        var fresh = fetch(req, isNav ? { cache: "no-cache" } : {})
          .then(function (res) {
            /* پاسخ opaque (قلم‌های بیرونی) هم قابل ذخیره است؛ شکست ذخیره، پاسخ را خراب نمی‌کند */
            if (res && (res.ok || res.type === "opaque"))
              c.put(req, res.clone()).catch(function () {});
            return res;
          })
          .catch(function () {
            return hit || offlinePage();
          });
        /* تا مرورگر پیش از پایان به‌روزرسانی پس‌زمینه، این کارگر را خاموش نکند */
        e.waitUntil(
          fresh.catch(function () {
            return null;
          }),
        );
        return hit || fresh;
      });
    }),
  );
});

/* وقتی نه کشی هست و نه اینترنت، به‌جای صفحه‌ی خطای مرورگر یک پیام خوانا نشان می‌دهیم */
function offlinePage() {
  return new Response(
    "<!doctype html><html lang=fa><head><meta charset=utf-8>" +
      "<meta name=viewport content='width=device-width,initial-scale=1'>" +
      "<title>مُهر — اتصال قطع است</title></head>" +
      "<body style='margin:0;font:16px Vazirmatn,Tahoma,sans-serif;direction:rtl;" +
      "text-align:center;padding:48px 24px;color:#16213a;background:#eceff4'>" +
      "<div style='max-width:420px;margin:auto'>" +
      "<h2 style='margin:0 0 12px'>اتصال قطع است</h2>" +
      "<p style='color:#434e68;line-height:1.9'>نسخه‌ی ذخیره‌شده‌ی برنامه روی این دستگاه نیست و اینترنت هم وصل نیست.<br>" +
      "یک‌بار با اینترنت صفحه را باز کنید تا ذخیره شود؛ بعد از آن بدون اینترنت هم باز می‌شود.</p>" +
      "<button onclick='location.reload()' style='font:16px inherit;padding:12px 24px;" +
      "border-radius:12px;border:0;background:#1f3a8a;color:#fff;cursor:pointer'>تلاش دوباره</button>" +
      "</div></body></html>",
    { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 200 },
  );
}

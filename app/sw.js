const CACHE_NAME = 'photo-layout-studio-v12';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Sửa (vòng 2): lấy bản mới từ mạng trước, chỉ dùng cache khi mất mạng.
  // Trước đây trả cache trước (stale-while-revalidate) nên trình duyệt đã mở
  // trang rồi vẫn nhận app.js cũ sau khi deploy bản sửa — kiểm chứng tưởng là
  // bản mới mà thật ra chạy bản cũ (đã gặp: cổng kiểm tra "đủ 2 nút xoay" có
  // từ v10 nên không phân biệt được v10/v11; phải dùng profile mới mới thấy
  // code mới). Ngoại tuyến vẫn mở được nhờ cache dự phòng.
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

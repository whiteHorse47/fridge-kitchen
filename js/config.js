// GitHub Pages 将登录与注册引向完整版网站。自行部署时请填写自己的 HTTPS API 地址。
// 本机及独立托管的完整版由服务器提供同源 /api。
window.FRIDGE_API_BASE = location.hostname.endsWith(".github.io")
  ? "https://whitehorse25.pythonanywhere.com/api"
  : "";

我的收藏 V2 部署準備版
1. GitHub 建立新的公開 repository，例如 my-collection。將本資料夾內所有檔案上傳到根目錄。Settings > Pages > Deploy from a branch > main / root。不要使用原本旅遊網站的 repository。
2. 開啟 Pages 提供的 HTTPS 網址。Android Chrome 選單 > 安裝應用程式（若支援）。安裝後測試其他 App 的分享選單是否出現我的收藏；不同裝置可能不支援 Web Share Target。分享後仍須按儲存。
3. Supabase 建立 Free 專案，不開通付費帳單。SQL Editor 執行 cloud.sql 一次。將 Project URL 與 publishable key（或 anon key）填入 config.js，切勿使用 service_role 或 secret key。
4. Google Cloud 建立 OAuth Web client，將 Supabase Auth 提供的 callback URL 設為 authorized redirect URI；在 Supabase Authentication > Providers > Google 填入 client ID 和 secret（只在 Supabase 後台）。在 URL Configuration 設定 Pages 網址為 Site URL，並加入實際 index.html 及根目錄網址為允許的 redirect URLs。Google OAuth 測試模式需加入自己的測試帳號。重新上傳 config.js。
5. 設定頁 Google 登入；首次上傳本機資料，另一裝置登入後下載。後續修改前先下載最新資料，修改後上傳。目前手動同步，沒有自動合併。下載會取代本機資料，先備份。
6. 本機舊版資料不會自動跨網址移轉；原版匯出 JSON 可保留備份，但目前匯入只擷取網址，不能完整還原分類筆記。
尚未實際部署、OAuth 登入或 Android 真機測試。免費服務有額度及政策限制。

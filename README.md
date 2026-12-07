# のんだ 💊

毎日お薬を飲んだかをワンタップで記録する PWA。

- 決まった時刻（1〜3回）にプッシュ通知。前の通知以降まだ記録がなければ次の時刻にも通知
- 通知をタップ → アプリが開き「飲んだ！」ボタンを押すだけで記録完了
- パートナーモード：共有コードで本人とつながり、今日飲んだか・カレンダー・ピルの状況を確認。本人の2回目以降の通知時刻にまだ未記録なら「まだ○○さんのチェックがありません」と通知

セットアップは **[SETUP.md](SETUP.md)** を見てください。

## 構成

| フォルダ | 内容 | 公開先 |
|---|---|---|
| `web/` | React + TypeScript + MUI + Vite の PWA | GitHub Pages（`.github/workflows/deploy.yml`） |
| `worker/` | API 中継 + 5分おきの Cron でプッシュ通知（Web Push を WebCrypto で実装） | Cloudflare Workers |
| `gas/` | スプレッドシートの読み書き（Apps Script Web アプリ） | Google Apps Script |

## データ（スプレッドシート）
- `users`：本人（userId, 名前, 通知時刻, 共有コード）
- `subscriptions`：通知の送り先（本人/家族の端末）
- `logs`：飲んだ記録（日付, takenAt）

1日の区切りは日本時間 0:00。通知時刻は 5 分刻み。

## 開発
```bash
cd web && npm install && npm run dev        # http://localhost:5173
cd worker && npm install && npx wrangler dev # http://localhost:8787（.dev.vars が必要）
```

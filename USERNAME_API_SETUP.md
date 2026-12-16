# MY X 2026 — restricted X API test worker

このWorkerは**開発用の接続ひな形**です。現時点では未デプロイで、GitHub Pagesのユーザー名機能はまだ実データ取得を行いません。

## 先に確認すること

- X Developer Agreementは法的な契約です。未成年者が単独で承諾・利用設定を進めないでください。保護者が契約条件を確認し、必要な場合は保護者自身が管理してください。
- XのPay-per-use料金は投稿の読み取りが1件$0.005、ユーザーの読み取りが1件$0.010です。最大1,000件の投稿とプロフィール1件を取得する場合、最大概算は$5.01です（実際の請求額は返却件数等によります）。
- Pay-per-useはホビープロジェクトや少数の利用者を想定しており、広く一般公開する前にXへ利用範囲を確認してください。必要な範囲を超える場合はEnterprise等の別契約が必要になる可能性があります。
- このひな形はテスト用に、許可されたユーザー名のリスト、アクセスPIN、1日1回の全体上限を要求します。一般公開用ではありません。
- XのBearer Token、WorkerのPINは絶対にGitHubへ保存しないでください。

## Workerの仕様

- `GET /health` — 設定状態のみ返す
- `GET /api/x/2026?username=...` — 2026年の公開投稿を最大1,000件取得
- リプライを含み、リポストは除外
- 鍵付きアカウントは取得しない
- XのデータをWorker側へ保存しない。レスポンスをブラウザへ返すだけ
- Durable Objectに保存するのは1日1回の利用カウンターのみ
- 反応数は取得時点の公開値で、投稿時点の履歴値ではない

## デプロイに必要な環境変数 / Secret

Cloudflare WorkerのSettings → Variables and Secretsで設定します。

- Secret `X_BEARER_TOKEN`: XアプリのBearer Token
- Secret `API_ACCESS_PIN`: 8文字以上のテスト用PIN（Xのキーとは別のもの）
- Variable `ALLOWED_USERNAMES`: テスト対象アカウントだけをカンマ区切りで指定
- Variable `ALLOWED_ORIGIN`: `https://soraemonmi.github.io`

Wranglerの設定はこのフォルダの `wrangler.toml` を使います。WorkerのデプロイとX APIの利用設定は、保護者・管理者が規約と費用を確認した後に行ってください。

## フロント側の接続

Workerが正式に設定された後、ルートの `username-mode-config.js` にWorkerのURLを設定します。URLだけを置き、Bearer TokenやPINは絶対に書かないでください。利用者にはWorkerのアクセスPINを管理者から別経路で案内します。

GitHub PagesのURLだけではX APIを安全に呼び出せないため、Workerの設定が終わるまではユーザー名モードは「準備中」と表示されます。

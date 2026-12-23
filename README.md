# シマエナガのけいさんチャレンジ

GitHub Pagesで公開できる、iPhone・iPad向けの計算カードアプリです。外部ライブラリ・ビルド作業は不要です。

## 問題仕様

- ① 1〜9の足し算、答え10以下：45問（順番の違いは別問題）
- ② 1桁同士の引き算で答え1〜9：36問 ＋ 10−1〜9：9問、合計45問
- ③ 1桁同士の足し算で答え11〜18：36問（順番の違いは別問題）＋ 10と1〜9の足し算を両方向：18問、合計54問
- ④ 11〜18から1〜9を引いて答え1〜9：36問

各セット開始時に全問をシャッフルします。同じセット内で問題は重複しません。間違えた問題はその場に残り、正解するまで次へ進みません。

## 問題数の検証

Node.jsがある環境では、フォルダ内で `node test-problems.js` を実行すると問題数・条件・重複・逆順の足し算を検証できます。

## GitHub Pagesで公開する手順

1. GitHubにログインし、右上の **＋ → New repository** を選びます。
2. Repository name に `keisan-card` などを入力します。Publicを選び、**Create repository** を押します。
3. 作成したリポジトリの **Add file → Upload files** を選びます。
4. このフォルダの中身（`index.html`、`styles.css`、`problem-bank.js`、`app.js`、`manifest.json`、`sw.js`、`shimaenaga.svg`、`shima-icon.svg`、`apple-touch-icon.png`、`README.md`、`test-problems.js`）をまとめてドラッグ＆ドロップします。フォルダ自体ではなく、中にあるファイルをアップロードしてください。
5. **Commit changes** を押して保存します。
6. リポジトリの **Settings → Pages** を開きます。
7. **Build and deployment** の Source を `Deploy from a branch` にし、Branchを `main`、フォルダを `/ (root)` にして **Save** を押します。
8. 1〜数分待つと、同じPages画面に `https://あなたのGitHubユーザー名.github.io/keisan-card/` のような公開URLが表示されます。

## iPhone・iPadのホーム画面に追加

1. Safariで公開URLを開きます（アプリ内ブラウザではなくSafariを使用）。
2. 共有ボタンを押します。
3. **ホーム画面に追加** を選び、追加します。
4. ホーム画面のアイコンから起動できます。PWAとして一部のファイルはオフラインでも利用できます。

## 記録について

最高記録と直近100回の履歴は、利用中のブラウザのlocalStorageに保存されます。iPhoneとiPadの間では同期されません。Safariの履歴・Webサイトデータ削除などで消える場合があります。

正答率は「最初の回答で正解した問題数 ÷ 全問題数」です。タイムはチャレンジ開始から全問正解まで。最高記録はタイムが速いものを優先し、同タイムなら正答率が高い方を優先します。

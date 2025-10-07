const express = require('express');
const AWS = require('aws-sdk');
const fetch = require('node-fetch');
const cors = require('cors');
const app = express();
const port = 3000;

// CORSを有効にする
app.use(cors());
// JSON形式のリクエストボディを解析
app.use(express.json());

// AWS設定
// 環境変数や認証情報を設定する必要があります
const S3_BUCKET_NAME = 'harada-advice-system-test'; // s3バケット名
const REGION = 'ap-northeast-1'; // 例: 東京リージョン

// S3クライアントを初期化
const s3 = new AWS.S3({
    region: REGION
});

// 静的ファイル（index.html）の提供
app.use(express.static('public'));

// S3へのログ保存エンドポイント
app.post('/upload', (req, res) => {
    const { key, body } = req.body;
    if (!body || !key) {
        return res.status(400).send('keyまたはbodyがありません。');
    }

    const params = {
        Bucket: S3_BUCKET_NAME,
        Key: key,
        Body: body,
        ContentType: 'text/plain'
    };

    s3.upload(params, (err, data) => {
        if (err) {
            console.error('S3へのアップロードに失敗しました:', err);
            return res.status(500).send('サーバーエラー: アップロード失敗');
        }
        console.log('S3に保存しました:', data.Location);
        res.status(200).json({ message: '保存に成功しました。', location: data.Location });
    });
});

// コード実行エンドポイント
app.post('/run-code', async (req, res) => {
    const { code, language, stdin } = req.body;
    const PISTON_API_URL = "https://emkc.org/api/v2/piston/execute";

    try {
        const response = await fetch(PISTON_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                language: language,
                version: "10.2.0",
                files: [{ content: code }],
                stdin: stdin
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API Error: ${response.status} - ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('コード実行に失敗しました:', error);
        res.status(500).json({
            error: 'コードの実行に失敗しました。',
            details: error.message
        });
    }
});

app.listen(port, () => {
    console.log(`サーバーが http://localhost:${port} で起動しました。`);
});
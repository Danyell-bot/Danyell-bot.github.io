// title in our catalogue = title on Spotify, for songs the stores romanize or translate. artist | ours | theirs (checked by hand)
module.exports = `
Eve|Kaikai Kitan|廻廻奇譚
Eve|Ao No Waltz|蒼のワルツ
Eve|Dramaturgy|ドラマツルギー
Eve|Last Dance|ラストダンス
Tatsuya Kitani|Where Our Blue Is|青のすみか
Tatsuya Kitani|Scar|スカー
Goose house|Hikarunara|光るなら
LiSA|Gurenge|紅蓮華
LiSA|homura|炎
LiSA|Akeboshi|明け星
LiSA|Datte Atashino Hero|だってアタシのヒーロー。
LiSA|Shirogane|白銀
LiSA|Shirushi|シルシ
Creepy Nuts|Otonoke|オトノケ - Otonoke
ELLEGARDEN|Carmine|カーマイン
milet|Koi Kogare|コイコガレ
BLUE ENCOUNT|Polaris|ポラリス
AiNA THE END|Luminous|ルミナス - Luminous
Ikimonogakari|Netsujo No Spectrum|熱情のスペクトラム
Ikimonogakari|Blue Bird|ブルーバード
SPYAIR|Imagination|イマジネーション
SPYAIR|Orange|オレンジ
Nogizaka46|Tsukino Ookisa|月の大きさ
Aimer|Zankyosanka|残響散歌
Yorushika|Sunny|晴る
Mrs. GREEN APPLE|Inferno|インフェルノ
Mrs. GREEN APPLE|KUSUSHIKI|クスシキ
Mrs. GREEN APPLE|Lilac|ライラック
amazarashi|Sora Ni Utaeba|空に歌えば
amazarashi|Kisetsu Wa Tsugitsugi Shindeiku|季節は次々死んでいく
amazarashi|kyoukaisen|境界線
Shoko Nakagawa|Sorairo Days|空色デイズ
BURNOUT SYNDROMES|Hikariare|ヒカリアレ
Soushi Sakiyama|Akari|燈
miwa|Update|アップデート
Motohiro Hata|Toumeidatta Sekai|透明だった世界
ano|Chu,Tayousei.|ちゅ、多様性。
ano|Happy Lucky Chappy|ハッピーラッキーチャッピー
King Gnu|Sakayume|逆夢
King Gnu|Ichizu|一途
aiko|Koi wo Shita nowa|恋をしたのは
ClariS|Connect|コネクト
ClariS|Colorful|カラフル
QUEEN BEE|VIOLENCE|バイオレンス
QUEEN BEE|Mephisto|メフィスト
wacci|Aiwakusuri|愛は薬
MY FIRST STORY|MUGEN|夢幻
MY FIRST STORY|Tokoshie|永久 -トコシエ-
Sayuri|Sorewa Chiisana Hikarinoyouna|それは小さな光のような
ASIAN KUNG-FU GENERATION|Rewrite|リライト
UNISON SQUARE GARDEN|Chaos Ga Kiwamaru|カオスが極まる
UNISON SQUARE GARDEN|Boujaku No Charisma|傍若のカリスマ
UNISON SQUARE GARDEN|Sugar Song And Bitter Step|シュガーソングとビターステップ
BUMP OF CHICKEN|Answer|アンサー
SUDA MASAKI|Longhope Philia|ロングホープ・フィリア
SUDA MASAKI|Longhope Philia TV Limited|ロングホープ・フィリア
sumika|Fiction|フィクション
sumika|Fanfare|ファンファーレ
sumika|Higher Ground|ハイヤーグラウンド
Uru|Ambivalent|アンビバレント
Uru|Kamihitoe|紙一重
SUPER BEAVER|Hitamuki|ひたむき
SUPER BEAVER|Toppako|突破口
jo0ji|Yoake no uta|よあけのうた - Yoake no uta
Vaundy|RUN SAKAMOTO RUN|走れSAKAMOTO
Masayoshi Oishi|KIMIJA NAKYA DAME MITAI|君じゃなきゃダメみたい
KANA-BOON|Song of the Dead|ソングオブザデッド
CHiCO with HoneyWorks|Kessen spirit|決戦スピリット
CHiCO with HoneyWorks|Sekaiwa Koi Ni Ochiteiru|世界は恋に落ちている
GEMN|Fatal|ファタール - Fatal
supercell|Utakata Hanabi|うたかた花火
supercell|Kimino Shiranai Monogatari|君の知らない物語
Omoinotake|Hitorigoto|ひとりごと
Omoinotake|Tsubomi|蕾
EGOIST|Namae No Nai Kaibutsu|名前のない怪物
Kiro Akiyama|Identity|アイデンティティ
BABYMETAL|Kasuka na Hana|かすかなはな - Kasuka na Hana
TK from Ling tosite sigure|Tagatame|誰我為
kessoku band|seisyun complex|青春コンプレックス
kessoku band|Karakara|カラカラ
yama|color|色彩
Yuuri|Curtain Call|カーテンコール
WurtS|Doukashiteru|どうかしてる
Riria.|Anata No Sobani.|貴方の側に。
SIX LOUNGE|kitakaze|キタカゼ
ReoNa|Niji No Kanatani|虹の彼方に
KOBUKURO|Tsubomi|蕾 (つぼみ)
Yoko Takahashi|A Cruel Angel's Thesis|残酷な天使のテーゼ
`.trim().split('\n').map(l => l.split('|'));

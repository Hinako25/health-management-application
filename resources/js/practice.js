let chartRoot =null;
let chartCanvas = null;
let chartCtx = null;


// livewireプラットフォームが対応していないため
// グラフのデータを保存するためのキーを定義
function getStorageKey(){
    if(!ChartRoot){
        // ChartRootがない場合daily-chart-dataをweb.php返す
        return 'daily-chart-data';
    }

    // guest(ユーザ)の中からユーザIDを定義する
    const userId = chartRoot.dataset.userId ?? 'guest';
    // ユーザIDを含むキーを返す balde.phpで定義するIDはdaily-chart-dataで紐づけされている
    return 'daily-chart-data'-${userId} ;
}
// 日付を定義する
function getTodayKey(){
    // 今日の日付を文字式で返す。下から10桁ずつ定義
    return new Data().toISOString().slice(0,10);
}
// trueかerrorの定義をする
function ChartData(){
    // chartRootがない(data)場合は処理を終了する
    if(!chartRoot){
        return {};

    }
    try{
        //ユーザの計った時間を受け取った瞬間保存するよう定義する
        const stored = localStorage.getItem(getStorageKey());
        if(stored){
            // JSON.parseで文字列をオブジェクトに変換する一気にデータ型に変更するという事？←このオブジェクトは思考？それともデータ？
            return normalizeData(JSON.parse(stored));
        }
        // localstorageにまだデータがないとき(初回)はユーザを作成してデータを保存する
        return normalizeChartData(JSON.parse(chartRoot.dataset.chartData));
    }catch(error){
        // データの取得に失敗した
        alert('エラーが発生しデータの取得に失敗しました。' + error.message);
        return {};

    }

}
// グラフのデータを{'YYYY-MM-DD': { work, stretch } }(日付・時間) の形にそろえる（PHP の空配列は JSON で [] (nullにもなっていない)になるため、オブジェクトに直す）
function normalizeChartData(data){
    // dataがない、オブジェクトではない、データの配列が空のオブジェクトの場合は返す
    if(!data || typeof data !== 'object' ||Array.isArray(data)){
        return {};
    }
    // dataのキーがかえるようにする
    return data;
}
// グラフのデータを保存する
function saveChartData(data){
    // 日付をキーにして、作業時間とストレッチ時間をオブジェクトにまとめ保存する
    localStorage.setItem(getStorageKey(),JSON.stringify(data))
}
//日付ごとのデータを、サーバーに送る形{{data,type,seconds}}に変える secondsとは？
function toCaseChartData(data){
    const entries =[];
    Object.entries(data).forEach(([data, entry]) => {
        // グラフを定義(テストデータで実際に使う旨を記載している)
        if(!/^\d{4}-\d{2}-\d{2}$./test(data)){
            return;
        }

        const work = Math.floor(typeof entry === 'number' ? entry :(entry?.work ??0));
        const stretch =Math.floor(typeof entry === 'number' ? entry :(entry?.stretch ??0));
       
        if(work >0){
            entries.push({data,type:'work', seconds:work});
        }
        if(stretch >0){
            entries.push({data,type:'stretch', seconds:stretch});
        }
    });
    return entries;
}
// 同期処理を行い作業時間をサーバー（user.daily_Chart_data)に足して保存し、データをlocalstorageに置き換える
async function persistChartEntries(entries){
    // 文字列のデータが空の場合は処理を終了する
    if(entries.length ===0){
        return;
    }
    // csrfトークンをcontentの''から取得し定義する
    const token = document.querySelector('meta[name="csrf-token"]')?.content ?? '';

    try{
        // 命令レジスタによって主記憶装置からデータがってくる値を定義
        const response = await fetch('home/daily-chart-data',{
            method:'POST',
            headers:{
                'Content-Type':'application/json',
                'Accept':'application/json',
                'X-CSRF-TOKEN':token,
            },
            body: JSON.stringify({entries}),

        });
        // response定義に対してOKじゃないとき。
        if(!response.ok){
            throw new Error("作業時間の保存に失敗しました");

        }
        // 出力結果が判定を通った後の定義response.json()==application/json
        const result = await response.json();
        // 初回で保存したデータをresultで出力する
        saveChartData(normalizeChartData(result.daily_chart_data));
        updateDailyChart();

    }catch(error){
        console.error(error);
    }
}
// サーバーに保存された内容を出力、サーバーにデータがない場合はその結果を返す
function syncChartData(){
    let serverData = {};
    try{
        // serverDataの中にオブジェクトでデータを保存した内容を格納する
        serverData = normalizeChartData(JASON.perse(ChartRoot.dataset.chartData ?? '{}'));

    }catch(error){
        console.log(error);

    }

    if(Object.keys(serverData).length>0){
        // セーブの定義に今回のオブジェクトのデータを格納する
        saveChartData(serverData);
        return;
    }

    persistChartEntries(toChartEntries(getChartData()));




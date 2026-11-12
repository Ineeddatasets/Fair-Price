/**
 * Category names and units in the app's other languages, shared by the server (assistant search)
 * and the mobile app (UI and offline search). Keyed by slug; English names come from the database.
 */
export const CATEGORY_NAMES: Record<string, Partial<Record<"ko" | "ja" | "zh" | "es", string>>> = {
  "tricycle-short-trip": { ko: "트라이시클, 단거리", ja: "トライシクル（近距離）", zh: "三轮摩托车，短途", es: "Triciclo, trayecto corto" },
  "jeepney-minimum-fare": { ko: "지프니 기본요금", ja: "ジプニー初乗り運賃", zh: "吉普尼起步价", es: "Jeepney, tarifa mínima" },
  "taxi-naia-to-makati": { ko: "택시, 공항(NAIA)→마카티", ja: "タクシー（空港NAIA→マカティ）", zh: "出租车，机场(NAIA)到马卡蒂", es: "Taxi, aeropuerto NAIA a Makati" },
  "grab-naia-to-makati": { ko: "그랩, 공항(NAIA)→마카티", ja: "Grab（空港NAIA→マカティ）", zh: "Grab 专车，机场(NAIA)到马卡蒂", es: "Grab, aeropuerto NAIA a Makati" },
  "motorcycle-taxi-5km": { ko: "오토바이 택시, 5km", ja: "バイクタクシー（5km）", zh: "摩托出租，5 公里", es: "Mototaxi, 5 km" },
  "aircon-cleaning": { ko: "에어컨 청소", ja: "エアコン清掃", zh: "空调清洗", es: "Limpieza de aire acondicionado" },
  "laundry-per-kg": { ko: "세탁 (세탁·건조·개기)", ja: "ランドリー（洗濯・乾燥・たたみ）", zh: "洗衣（洗、烘、叠）", es: "Lavandería, lavar y doblar" },
  "plumber-leak-repair": { ko: "배관공, 누수 수리", ja: "配管工（水漏れ修理）", zh: "水管工，修漏水", es: "Fontanero, reparar fuga" },
  "electrician-small-fix": { ko: "전기 기사, 간단한 수리", ja: "電気工事（小修理）", zh: "电工，小修", es: "Electricista, arreglo pequeño" },
  "house-cleaning-half-day": { ko: "집 청소, 반나절", ja: "ハウスクリーニング（半日）", zh: "家庭保洁，半天", es: "Limpieza de casa, medio día" },
  "water-refill-5-gallon": { ko: "생수 리필, 5갤런", ja: "飲料水の詰め替え（5ガロン）", zh: "桶装水续装，5 加仑", es: "Recarga de agua, 5 galones" },
  "lpg-refill-11kg": { ko: "LPG 가스 충전, 11kg", ja: "LPGガス詰め替え（11kg）", zh: "液化气充装，11 公斤", es: "Recarga de gas LPG, 11 kg" },
  "phone-screen-replacement": { ko: "휴대폰 화면 교체", ja: "スマホ画面交換", zh: "手机换屏", es: "Cambio de pantalla de móvil" },
  "car-oil-change": { ko: "자동차 오일 교환, 세단", ja: "車のオイル交換（セダン）", zh: "汽车换机油，轿车", es: "Cambio de aceite, sedán" },
  "motorcycle-oil-change": { ko: "오토바이 오일 교환", ja: "バイクのオイル交換", zh: "摩托车换机油", es: "Cambio de aceite de moto" },
  "shoe-resole": { ko: "신발 수선, 밑창 교체", ja: "靴修理（ソール交換）", zh: "修鞋，换鞋底", es: "Reparación de calzado, suela" },
  "pants-hemming": { ko: "바지 기장 수선", ja: "ズボンの裾上げ", zh: "裤子改短", es: "Bajo de pantalón" },
  "haircut-barbershop": { ko: "이발 (바버숍)", ja: "散髪（バーバー）", zh: "理发（理发店）", es: "Corte de pelo, barbería" },
  "haircut-salon": { ko: "미용실 커트", ja: "ヘアカット（サロン）", zh: "剪发（美发沙龙）", es: "Corte de pelo, salón" },
  "manicure-pedicure": { ko: "매니큐어·페디큐어", ja: "マニキュア・ペディキュア", zh: "美甲和美足", es: "Manicura y pedicura" },
  "massage-1-hour": { ko: "마사지, 1시간", ja: "マッサージ（1時間）", zh: "按摩，1 小时", es: "Masaje, 1 hora" },
  "rice-per-kg": { ko: "쌀, 1kg", ja: "米（1kg）", zh: "大米，每公斤", es: "Arroz, por kg" },
  "pork-kasim-per-kg": { ko: "돼지 앞다리살(카심), 1kg", ja: "豚肩肉（カシム）1kg", zh: "猪前腿肉（kasim），每公斤", es: "Paleta de cerdo (kasim), por kg" },
  "eggs-tray-of-30": { ko: "달걀 30개 한 판", ja: "卵（30個入り）", zh: "鸡蛋，30 个一盘", es: "Huevos, bandeja de 30" },
  "whole-chicken-per-kg": { ko: "통닭, 1kg", ja: "丸鶏（1kg）", zh: "整鸡，每公斤", es: "Pollo entero, por kg" },
};

export const UNITS: Record<string, Partial<Record<"ko" | "ja" | "zh" | "es", string>>> = {
  "per trip": { ko: "1회", ja: "1回", zh: "每趟", es: "por viaje" },
  "per ride": { ko: "1회 승차", ja: "1乗車", zh: "每次乘坐", es: "por trayecto" },
  "per unit": { ko: "1대", ja: "1台", zh: "每台", es: "por equipo" },
  "per kg": { ko: "1kg당", ja: "1kgあたり", zh: "每公斤", es: "por kg" },
  "per job": { ko: "1건", ja: "1件", zh: "每次", es: "por trabajo" },
  "per visit": { ko: "1회 방문", ja: "1回訪問", zh: "每次上门", es: "por visita" },
  "per gallon": { ko: "1통", ja: "1本", zh: "每桶", es: "por garrafón" },
  "per tank": { ko: "1통", ja: "1本", zh: "每罐", es: "por tanque" },
  "per phone": { ko: "1대", ja: "1台", zh: "每部", es: "por teléfono" },
  "per service": { ko: "1회", ja: "1回", zh: "每次", es: "por servicio" },
  "per pair": { ko: "1켤레", ja: "1足", zh: "每双", es: "por par" },
  "per cut": { ko: "1회", ja: "1回", zh: "每次", es: "por corte" },
  "per session": { ko: "1회", ja: "1回", zh: "每次", es: "por sesión" },
  "per hour": { ko: "1시간", ja: "1時間", zh: "每小时", es: "por hora" },
  "per tray": { ko: "1판", ja: "1パック", zh: "每盘", es: "por bandeja" },
};

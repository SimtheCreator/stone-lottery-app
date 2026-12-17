export const EXPECTED_PARTICIPANTS = Object.freeze([
  '30063',
  '30141',
  '30009',
  '30400',
  '30226',
  '30384',
  '30661',
  '30689',
  '30047',
  '30090',
  '30374',
  '30746',
  '30654',
  '30695',
  '30729',
  '30156',
  '30178',
  '30180',
  '30295',
  '30458',
  '30579',
  '30039',
  '30551',
  '30671',
  '30690',
  '30700',
  '30370',
  '30748',
  '30316',
  '30169',
  '30387',
  '30402',
  '30121',
  '30336',
  '30769',
  '30767',
  '30346',
  '30736',
  '30173',
  '30233',
  '30441',
  '30572',
  '30074',
  '30245',
]);

export const normalizeParticipantCode = (value) => (
  String(value ?? '').trim().toUpperCase()
);

export const EXPECTED_PARTICIPANT_SET = new Set(EXPECTED_PARTICIPANTS);

// Test accounts stay in historical Firebase data but are excluded from official views.
export const EXCLUDED_PARTICIPANT_CODES = Object.freeze(['IL201']);
export const EXCLUDED_PARTICIPANT_SET = new Set(EXCLUDED_PARTICIPANT_CODES);

export const isExpectedParticipant = (value) => (
  EXPECTED_PARTICIPANT_SET.has(normalizeParticipantCode(value))
);

// Display names are keyed by employee code so names never depend on spreadsheet row order.
export const PARTICIPANT_NICKNAMES = Object.freeze({
  '30002': 'พี่โป้ง',
  '30141': 'พี่แต',
  '30226': 'พี่นัท',
  '30009': 'พี่หนึ่ง',
  '30400': 'พี่แจ็ค',
  '30063': 'พี่แดน',
  '30039': 'โซเฟีย',
  '30336': 'ขวัญ พีรญา',
  '30551': 'บี',
  '30671': 'เก่ง',
  '30690': 'กิฟท์',
  '30700': 'ฝ้าย',
  '30767': 'ขวัญ รวินันท์',
  '30370': 'พี่กอล์ฟ',
  '30748': 'ข้าว',
  '30316': 'พี่จอย',
  '30169': 'พี่ปุ๊กปิ๊ก',
  '30387': 'พี่อุ๊',
  '30402': 'พี่น้ำ',
  '30121': 'พี่แอ้',
  '30384': 'หนุ่ม',
  '30661': 'ครีม',
  '30689': 'หยา',
  '30047': 'พี่เอ',
  '30090': 'พี่ชัช',
  '30374': 'เบียร์',
  '30746': 'วรรณ',
  '30695': 'นะ',
  '30729': 'ปลา',
  '30769': 'วา',
  '30654': 'กาย',
  '30156': 'ออย จิตรติมา',
  '30178': 'นึก',
  '30295': 'ออย ปิ่นปินัทธ์',
  '30458': 'น๊อต',
  '30579': 'การ์ตูน',
  '30346': 'พี่ต้อม',
  '30233': 'จ้าร์',
  '30245': 'พี่มาแชล',
  '30572': 'อุ้ย',
  '30173': 'พี่ปู',
  '30441': 'ยุ',
  '30074': 'แนน',
  '30180': 'ออม ปิยดา',
  '30736': 'ซิม',
});

export const getParticipantNickname = (value) => (
  PARTICIPANT_NICKNAMES[normalizeParticipantCode(value)] || ''
);

# Stone Lottery App Progress

เอกสารนี้คือบันทึกสถานะล่าสุดของโปรเจกต์ ใช้เป็น memory กลางก่อนพัฒนารอบถัดไป

## สถานะระบบปัจจุบัน

- Frontend เป็น React + Vite
- Backend หลักใช้ Firebase Cloud Firestore แบบ realtime
- Production deploy ผ่าน Vercel จาก GitHub
- Admin Dashboard ใช้รหัส Admin ก่อนเข้าใช้งาน
- ข้อมูลหลักใน Firestore:
  - `selections`: หมายเลขที่ถูกผนึกแล้ว
  - `participants`: จอมเวท/รหัสพนักงานที่เลือกแล้ว
  - `logs`: พงศาวดารกิจกรรมล่าสุด
  - `round_archives`: ประวัติงวดเก่าสำหรับสถิติและคำทำนายปลายซีซั่น

## สิ่งที่ทำแล้ว

- ผู้ใช้เข้ามาพร้อมกันและแย่งผนึกหมายเลขได้ผ่าน Firestore transaction
- กันการเลือกเลขซ้ำจากคนเดิมในรอบเดียวกัน
- กันหมายเลขเดียวกันถูกผนึกโดยหลายคนพร้อมกัน
- มี UI ธีมเวทมนตร์และศิลา 00-99
- มีเอฟเฟกต์ศิลาแตก ค่อยๆ crack และสลักชื่อจอมเวทลงบนแผ่นศิลา
- มีเสียง crack แบบค่อยๆ แตก แทนเสียงทุบหนัก
- มี notice เตือนทันทีเมื่อจองซ้ำ เลขถูกครอบครอง หรือระบบผิดพลาด
- มี Admin Dashboard สำหรับดูสถานะปัจจุบัน ประวัติงวด และ Oracle pattern เบื้องต้น
- ปุ่ม `ล้างกระดานสำหรับงวดถัดไป` จะ archive งวดปัจจุบันก่อนล้าง
- ปุ่ม `ล้างข้อมูลทดสอบทั้งหมด` จะล้างข้อมูล test ทั้งกระดาน พงศาวดาร และ archive โดยไม่สร้าง archive ใหม่
- มี local preview fallback สำหรับ Admin Dashboard เพราะ local Vite ไม่มี Vercel API route จริง

## สถานะ Git และ Deploy

- ก่อน deploy ทุกครั้งให้เช็ก `git log -1 --oneline` เพื่อรู้ commit ล่าสุดจริง
- ถ้า GitHub/Vercel ยังอยู่ commit เก่ากว่า local `HEAD` แปลว่ายังต้อง push ใหม่ด้วย GitHub token
- Vercel จะ deploy อัตโนมัติเมื่อ GitHub `main` ได้รับ commit ล่าสุด
- ก่อนบอกว่า production พร้อม ต้องตรวจ Vercel Deployments ว่า build จาก commit ล่าสุดสำเร็จแล้ว

## Checklist ก่อนใช้งานจริง

- ตรวจ Vercel environment variables:
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_APP_ID`
  - `RESET_PASSWORD`
  - `FIREBASE_ADMIN_CONFIG`
- Smoke test production ด้วย 2 เครื่องหรือ 2 browser:
  - คนละรหัสพนักงานเลือกเลขต่างกันได้
  - สองคนแย่งเลขเดียวกันแล้วมีผู้ชนะคนเดียว
  - คนเดิมเลือกซ้ำไม่ได้
  - เลขที่ถูกผนึกแล้วกดซ้ำแล้วขึ้นเตือน
- Admin smoke test:
  - ต้องถามรหัสก่อนเข้า Dashboard
  - Reset งวดแล้วเกิด archive ใน `round_archives`
  - Purge test data แล้วล้าง `selections`, `participants`, `logs`, `round_archives`
  - หลัง purge กระดานกลับมาว่างพร้อมเริ่มข้อมูลจริง
- UX smoke test:
  - หน้าแรกบอกให้ใส่รหัสพนักงานชัดเจน
  - Scroll ได้ทั้ง desktop และ mobile
  - Board ไม่กระตุกจนกระทบการเลือก
  - เสียง crack เล่นหลัง user interaction เท่านั้น

## สิ่งที่ต้องอัปเดตหลังทุก milestone

- อัปเดต commit/deploy status
- เพิ่มปัญหาที่เจอจริงเข้า `Mistakes-and-Limitations.md`
- เพิ่มไอเดียหรือ decision ใหม่เข้า `Plan.md`
- ถ้ารอบจริงเริ่มแล้ว ห้าม purge test data โดยไม่ยืนยันอีกชั้น


## Milestone: Leaderboard Identity & Award Chronicle (feature branch)

- เพิ่มฉายาเฉพาะบุคคลจากพฤติกรรมการเลือกเลขจริง ได้แก่ การเลือกซ้ำ/ไม่ซ้ำ รูปแบบเลขคู่–คี่ และแนวโน้มช่วงเลข พร้อมตรารหัสผู้เล่นเพื่อป้องกันฉายาชนกัน
- เปลี่ยน Oracle Wrapped ให้ใช้ฉายาเฉพาะบุคคลทั้งบนหน้าไพ่และหน้า Grand Finale โดยยังคงชื่อสายไพ่เดิมเป็น archetype ประกอบ
- ปรับคำอ่านให้ระบุร่องรอยจริง เช่น ประวัติเลข จำนวนงวด สัดส่วนเลขคู่/คี่ เลขสูง/ต่ำ เลขเบิ้ล จังหวะเวลา และผลตรง/เฉียดเมื่อมีข้อมูล
- ปรับภาษาคำทำนายให้เป็นการอ่านรูปแบบการร่วมกิจกรรมเพื่อความบันเทิง ไม่สรุปนิสัยจริงหรือโยง HR/ผลงานงาน
- ปรับระบบรางวัลให้คืนรายชื่อผู้ได้อันดับร่วมครบถ้วนเมื่อคะแนนตามเกณฑ์ตัดสินเสมอกัน
- ปรับหน้า Leaderboard ให้แสดงตัวอย่างรางวัลและเปิดพงศาวดารรายชื่อทั้งหมดแบบค้นหาและแบ่งหน้า 12 รายชื่อ
- รวมเข้า `main` แล้วผ่าน PR #1 (`Personalize wizard titles and expand tied award rosters`) เมื่อ 15 ธันวาคม 2026; merge commit `a998e1083934eaeadfea9c78f8efe2fc185958ed`
- Vercel Production deployment ของ `main` หลัง PR #1 (commit `0e9a0cffe3ebd67e32ae86f93fb8a2491354567c`) รายงาน Deployment completed
- ข้อจำกัดการตรวจ: environment นี้ไม่สามารถ clone repository เพื่อรัน `npm run build` หรือ ESLint ในเครื่องได้ จึงยังไม่ได้ยืนยัน local Build/Lint และ responsive browser smoke test


## Milestone: Exclude IL201 Test Account

- นำ `IL201` ออกจากบัญชีผู้เข้าร่วมจริง เพื่อไม่ให้นับเป็นพนักงานในจำนวนผู้เข้าร่วม
- เพิ่มรายการรหัสทดลองที่ยกเว้นอย่างชัดเจน และกรองออกจากข้อมูลผู้เข้าร่วมก่อนคำนวณ Leaderboard/รางวัล
- ซ่อนรหัสทดลองนี้จากกลุ่มบัญชีที่ไม่อยู่ใน roster ใน Admin Dashboard และล้าง local session เก่าของรหัสนี้เมื่อเปิดแอปใหม่
- ปรับคำอธิบายรางวัลให้เป็นภาษาตรงไปตรงมา และเปลี่ยนคำว่า “ท้าย” เป็น “เลขหลักหน่วยตรง” ในสถิติผลรางวัล
- ปรับหัวตารางผลการจับคู่ให้แสดงครบทั้งเลขตรง เฉียด กลับหลัก และเลขหลักหน่วยตรง
- เก็บประวัติเดิมใน Firestore ไว้ ไม่ลบ archive หรือข้อมูลย้อนหลัง เพียงไม่นำมาคิดในสถิติทางการ
- รวมเข้า `main` ผ่าน PR #2 (`Exclude IL201 test account and clarify leaderboard awards`) ด้วย squash commit `a42b223490b804933f9d87323fce0dd0b75e4815`
- Vercel Preview ของ PR #2 รายงานสถานะ Ready ก่อน merge; local build/lint และ browser smoke test ยังไม่ได้รันใน environment นี้


## Milestone: Leaderboard Participant Nicknames

- เพิ่มชื่อเล่นจากชีต `ชื่อ Lucky Draw ปีใหม่` โดยจับคู่ด้วยรหัสพนักงาน ไม่ใช้ลำดับแถว
- ข้อมูลในชีตมี 45 รายชื่อ; 43 รหัสตรงกับบัญชีผู้เข้าร่วมปัจจุบัน และมีรหัส `30002`, `30180` เพิ่มเติมในแผ่นรายชื่อ แต่ไม่ได้เพิ่มสองรหัสนี้เข้า participant roster
- แสดงชื่อเล่นบนการ์ด Top 3, รายชื่อผู้ได้รับรางวัลแบบย่อ, หน้ารายชื่อรางวัลทั้งหมด และตาราง Leaderboard
- ปรับช่องค้นหาให้ค้นหาด้วยชื่อเล่นหรือรหัสพนักงานได้
- แสดงรหัสพนักงานเป็นข้อมูลรองใต้ชื่อเล่นเพื่อให้ตรวจสอบตัวบุคคลได้
- ตรวจ static mapping: ผู้เข้าร่วมปัจจุบัน 43 รหัสมีชื่อเล่นครบ; ยังไม่ได้รัน local build/lint หรือ browser smoke test
- รวมเข้า `main` ผ่าน PR #3 (`Add participant nicknames to Leaderboard`) ด้วย squash commit `a7028f088dc2fa7bc3c61467659c0440a62c8bce`
- Vercel Preview ของ PR #3 รายงานสถานะ Ready ก่อน merge; local build/lint และ browser smoke test ยังไม่ได้รันใน environment นี้


## Milestone: Leaderboard Clarity Polish (PR in progress)

- เปลี่ยนคำแสดงผลจาก "หลักหน่วยตรง" เป็น "เลขท้ายตรง X รอบ" ในรายการรางวัลและตารางอันดับ
- เปลี่ยนคำอธิบายผลจับคู่ใน Oracle Wrapped ให้ใช้คำ "เลขท้ายตรง" เหมือนกัน
- เอาคำว่า `ตรา [รหัสพนักงาน]` ออกจากฉายา เพราะรหัสพนักงานแสดงอยู่แยกแล้ว
- เอาชื่อสายไพ่/Archetype ออกจากหน้า Leaderboard เพื่อลดคำศัพท์ที่ทำให้สับสน (ยังคงอยู่ใน Oracle Wrapped)
- เปลี่ยนคำอธิบายรูปแบบเลข เช่น "พลังเลขคู่ 73%" เป็น "เลือกเลขคู่ 73%" และระบุช่วงเลข 00–49 / 50–99 ให้ชัดขึ้น
- เปลี่ยน "88 คะแนน" เป็น "คะแนนอันดับ 88" และเพิ่มส่วนกดเปิดดูสูตรคะแนน:
  - ตรงเป๊ะ 35 คะแนน/ครั้ง, เฉียด 14, สลับหลัก 12, เลขท้ายตรง 4
  - ร่วมกิจกรรม 3 คะแนน/งวด และช่วงต่อเนื่องสูงสุด 2 คะแนน/งวด
  - ระบุชัดว่าเป็นคะแนนจัดอันดับ ไม่ใช่เปอร์เซ็นต์หรือโอกาสถูกรางวัล
- เปลี่ยน Streak เป็น "ต่อเนื่องสูงสุด" และ "งวด" เป็น "งวดที่ร่วม" ในตาราง
- อยู่บน branch `fix/leaderboard-score-and-label-clarity`; รอ Vercel Preview และ review ก่อน merge


## Milestone: Leaderboard Clarity Polish

- เปลี่ยนคำผลตัวเลขท้ายเป็น `เลขท้ายตรง X รอบ` ในการ์ดรางวัลและตารางอันดับ และใช้คำเดียวกันบน badge ของ Oracle Wrapped
- เอา `ตรา [รหัสพนักงาน]` ออกจากฉายา เพราะรหัสแสดงอยู่แยกแล้ว
- ซ่อนชื่อสายไพ่/Archetype จากหน้า Leaderboard เพื่อลดคำตีความที่ไม่จำเป็น แต่ยังเก็บไว้ใน Oracle Wrapped
- ทำคำอธิบายรูปแบบเลขให้เป็นภาษาตรง เช่น `เลือกเลขคู่ 73%` และระบุช่วง `00–49` / `50–99`
- เปลี่ยนคะแนนที่แสดงเป็น `คะแนนอันดับ` พร้อมรายละเอียดสูตรแบบกดเปิด และระบุว่าไม่ใช่เปอร์เซ็นต์หรือโอกาสถูกรางวัล
- เปลี่ยน Streak เป็น `ต่อเนื่องสูงสุด` และแสดงจำนวนงวดที่ร่วมให้ชัด
- รวมเข้า `main` ผ่าน PR #4 (`Polish leaderboard labels and explain ranking score`) ด้วย squash commit `128dd4c9de1d1a37ecb03db1fcfae7dbe56f961f`
- Vercel Preview ของ PR #4 รายงานสถานะ Ready ก่อน merge; local build/lint และ browser smoke test ยังไม่ได้รันใน environment นี้


## Milestone: Award Speed & Number-Style Comparison (PR in progress)

- เปลี่ยนรางวัล `เลือกเลขช้าที่สุด` เป็น `คนไวสุด` และเปลี่ยนการจัดอันดับจากเวลาเฉลี่ยช่วงท้ายวันมาเป็นเวลาเฉลี่ยที่เร็วกว่า (ค่าเวลาเฉลี่ยน้อยกว่าได้อันดับสูงกว่า)
- เปลี่ยน metric ให้แสดง `เวลาเฉลี่ย HH:MM น.` และอธิบายว่าใช้เวลาเฉลี่ยที่เข้ามาเลือกเลข
- เปลี่ยนรางวัล `ยึดเลขเดิมมากที่สุด` เป็น `ไม่ท้อกับเลขเดิมมากที่สุด` พร้อม metric `เลขเดิม XX • เลือกซ้ำ N รอบ`
- จัดรางวัล `ไม่ท้อกับเลขเดิมมากที่สุด` และ `เปลี่ยนเลขหลากหลายที่สุด` ให้อยู่ในกรอบเปรียบเทียบเดียวกัน มีหัวข้อร่วมและวางข้างกันบน desktop; responsive เป็นแนวตั้งบน mobile
- การเปลี่ยนแปลงอยู่บน branch `feature/award-speed-and-number-style-pair`; รอ Vercel Preview และ review ก่อน merge


## Milestone: Award Speed & Number-Style Comparison

- เปลี่ยนรางวัล `เลือกเลขช้าที่สุด` เป็น `คนไวสุด` และจัดอันดับโดยใช้เวลาเฉลี่ยที่เร็วกว่า (ค่าเฉลี่ยน้อยกว่าได้อันดับสูงกว่า)
- แสดง metric เป็น `เวลาเฉลี่ย HH:MM น.` เพื่อบอกเกณฑ์ของรางวัล
- เปลี่ยนรางวัล `ยึดเลขเดิมมากที่สุด` เป็น `ไม่ท้อกับเลขเดิมมากที่สุด` และแสดงเลขที่เลือกซ้ำกับจำนวนรอบ
- จัดรางวัล `ไม่ท้อกับเลขเดิมมากที่สุด` และ `เปลี่ยนเลขหลากหลายที่สุด` ให้อยู่ในกรอบเปรียบเทียบเดียวกัน วางข้างกันบน desktop และเรียงแนวตั้งบน mobile
- รวมเข้า `main` ผ่าน PR #5 (`Pair opposite number-style awards and add fastest picker`) ด้วย squash commit `63f0aa9713d5c7c78d1bf4bd5fd41feacc12caed`
- Vercel Preview ของ PR #5 รายงานสถานะ Ready ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ

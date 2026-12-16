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


## Milestone: Top-Five Award Ranks & One-Digit Matching

- เปลี่ยนกล่องรางวัลให้แสดง 5 อันดับแรกตามเลขอันดับจริง โดยให้ผู้ที่มีคะแนน/เกณฑ์เสมอกันอยู่ในกลุ่มอันดับเดียวกัน (เช่น 1, 2, 2, 4, 5)
- ให้ข้อมูลรางวัลคำนวณอันดับต่อเนื่องครบทุกคน; การ์ดแสดงเฉพาะอันดับ 1–5 และเปิดพงศาวดารเมื่อมีอันดับหลังจาก 5 เพื่อดูตำแหน่งของทุกคน
- จัดกลุ่มคนอันดับเดียวกันในพงศาวดารด้วย และเปลี่ยน pagination ให้แบ่งตามกลุ่มอันดับเพื่อไม่ตัดกลุ่มคนเสมอกันข้ามหน้า
- ขยายเหรียญ/ป้ายอันดับในกล่องรางวัลให้เด่นขึ้น
- ปรับรางวัลคนไวสุดให้คิดเวลาเฉลี่ยจากเวลาที่เลือกในทุกงวดที่เข้าร่วม โดยทุกงวดเป็นข้อมูลถ่วงน้ำหนักเท่ากัน; แสดงจำนวนงวดที่ร่วม และหากเวลาเฉลี่ยแสดงผลเท่ากันให้คนที่เข้าร่วมมากกว่าอยู่ก่อน
- เปลี่ยนจากการตรวจเฉพาะหลักหน่วยเป็น `ถูก 1 หลัก`: หลักสิบหรือหลักหน่วยตรงในตำแหน่งเดียวกัน 1 ตำแหน่ง โดยไม่นับซ้ำกับเลขตรงเป๊ะ เฉียด หรือสลับหลัก
- เปลี่ยนคะแนนผลประเภทเดิมจากเลขท้ายตรงมาเป็นถูก 1 หลัก และใช้เกณฑ์ใหม่นี้ทั้ง Leaderboard, รางวัล, Oracle Wrapped และคำอธิบายคะแนน
- รวมเข้า `main` ผ่าน PR #6 (`Show top five award ranks and count one-digit matches`) ด้วย squash commit `2a1645c1271fd4e328a18b1980a054fa4a706bbd`
- Vercel Preview ของ PR #6 รายงานสถานะ Ready ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ


## Milestone: Historical Draw Result / Archive Reconciliation

- แก้การจับคู่ผลรางวัลกับ Archive จาก greedy scan ตามลำดับงวด เป็น global nearest-date matching โดยจัดคู่ที่ระยะห่างน้อยที่สุดก่อน และใช้ Archive/ผลรางวัลแต่ละรายการได้ครั้งเดียว เพื่อลดกรณี Archive ใกล้วันรางวัลกว่าถูกงวดเก่าดึงผลไปก่อน
- กำหนด time window 14 วันไว้เหมือนเดิม และใช้เวลา draw 16:00 น. Asia/Bangkok เป็นจุดอ้างอิง
- ปรับ API `/api/results` ให้ GET เติม `matchedCount`, `claimedCount`, `matchedParticipants` จาก `round_archives` สำหรับผลย้อนหลัง แม้ record เดิมเคยบันทึกจำนวนจากกระดานปัจจุบันผิดชุด
- ปรับ POST ให้จับคู่กับ archive โดยพิจารณาผลรางวัลที่มีอยู่ทั้งหมดพร้อมผลที่กำลังบันทึก เพื่อให้ใช้ archive เดียวกันเพียงหนึ่งผลต่อหนึ่งงวด
- หากยังไม่มี Archive ที่จับคู่ได้ จึง fallback ไปใช้ selections ปัจจุบัน เพื่อรองรับการบันทึกผลก่อน archive รอบนั้น
- แก้ priority ของ highlight ให้ใช้ `oneDigit` แทน legacy `tail`
- ตรวจ static checks ผ่าน และจำลองวันที่ 1 พ.ย. 2569 (16:00) เทียบ Archive 28 ต.ค. และ 2 พ.ย. พบว่า Archive 2 พ.ย. ใกล้ที่สุด (27 ชั่วโมงหลังผลออกรางวัล)
- ยังไม่สามารถอ่าน raw participant rows ของ Firestore archive จากเครื่องมือนี้ จึงยังยืนยันจากฐานข้อมูลโดยตรงไม่ได้ว่า archive 2 พ.ย. มี record `30689 = 85`; API/Leaderboard จะรายงานตามข้อมูลจริงใน archive หลัง Deploy
- รวมเข้า `main` ผ่าน PR #7 (`Reconcile draw results with the correct historical archive`) ด้วย squash commit `cedae163f0b1fadf9653f50cb53cd3b058488a76`
- Vercel Preview ของ PR #7 รายงานสถานะ Ready ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ


## Milestone: Three-Medal Award Cards & Fastest-Time Details

- เปลี่ยนการจัดอันดับรางวัลพิเศษเป็น Dense Ranking: อันดับเสมอกันใช้เลขอันดับเดียวกัน และอันดับถัดไปเลื่อนทีละ 1 (เช่น 1, 2, 2, 3)
- การ์ดรางวัลแสดงเฉพาะ 3 อันดับแรก โดยกลุ่มอันดับร่วมอยู่ใต้เหรียญเดียวกัน ไม่แสดงเลข #1/#2/#3 บนเหรียญ
- ขยายไอคอนเหรียญทอง เงิน ทองแดงให้เด่นขึ้น; ผู้ได้อันดับหลังจาก 3 ไปดูในพงศาวดาร โดยแสดงหมายเลขอันดับเพื่อค้นหาตำแหน่งได้
- พงศาวดารยังรวมคนอันดับร่วมอยู่ในกลุ่มเดียวกันและแบ่งหน้าตามกลุ่มอันดับ
- รางวัลคนไวสุดแสดงจำนวนงวดที่ร่วม เวลาเฉลี่ย และเวลาเร็วที่สุดที่เคยเลือกของแต่ละคน
- เปลี่ยนคำอธิบายเกณฑ์คะแนนจากส่วนพับได้เป็นข้อความแสดงค้างไว้ แบ่งเป็นรายการคะแนนที่สแกนอ่านได้ง่าย
- รวมเข้า `main` ผ่าน PR #8 (`Simplify award medals and make scoring rules visible`) ด้วย squash commit `e9c2fdd07c548a03b3ce7eb8549a6f5cb15d6ff6`
- Vercel Preview ของ PR #8 รายงานสถานะ Ready ก่อน merge


## Milestone: Explicit Draw Result ↔ Archive Linking

- ยกเลิกการจับคู่ผลรางวัลกับ Archive ด้วยวันที่ใกล้เคียงโดยอัตโนมัติทั้งใน API และ Leaderboard
- เพิ่ม `archiveId` เป็นความสัมพันธ์ชัดเจนระหว่างเอกสารผลรางวัลกับ `round_archives`; Archive หนึ่งรายการผูกกับผลรางวัลได้เพียงหนึ่งงวด และผลรางวัลหนึ่งงวดเลือก Archive เดียว
- ผลรางวัลเก่าที่ไม่มี `archiveId` จะมีสถานะ `unlinked`; API ส่ง `matchedCount/claimedCount` เป็น null และ Leaderboard จะไม่เอาผลนั้นไปคำนวณ จนกว่า Admin จะยืนยัน Archive ที่ถูกต้อง
- เพิ่ม dropdown เลือก Archive ใน Admin พร้อม preview รายชื่อผู้เลือกเลขที่ตรงกับเลขรางวัลก่อนกดยืนยัน
- เพิ่มปุ่มแก้ไข/ผูก Archive ให้กับผลรางวัลเก่าที่ยังไม่ยืนยัน และแสดงสถานะจำนวนงวดที่ผูก Archive แล้ว
- ปรับ API POST ให้ต้องส่ง Archive ID, ตรวจว่ามีอยู่จริง และป้องกัน Archive เดียวถูกใช้ซ้ำกับหลายผลรางวัล
- ปรับ API GET ให้คำนวณรายชื่อผู้ถูกใหม่จาก Archive ID ที่ผูกไว้โดยตรง ไม่ใช้ค่าจำนวนผู้ถูกเดิมที่อาจคำนวณจากกระดานผิดงวด
- ปรับ Public results ให้ส่ง archiveId/archiveStatus และ analytics ให้เอาผลไปผูกกับ round ที่มี ID ตรงกันเท่านั้น
- ไม่แก้ไขหรือลบเอกสาร Archive หรือผลรางวัลเดิมโดยอัตโนมัติ; การผูกย้อนหลังต้องให้ Admin เลือกและตรวจ preview เอง
- รวมเข้า `main` ผ่าน PR #9 (`Require explicit archive links for accurate historical results`) ด้วย squash commit `604ee65ab788b30bc6ea6ec9e5ab55f059ceba18`
- Vercel Preview ของ PR #9 รายงานสถานะ Ready ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ


## Milestone: Oracle Horoscope & History Clarity

- จัดหน้า Oracle Wrapped ตอน Grand Finale ให้เป็นสัดส่วน: สรุปลายเซ็นตัวเลข/จำนวนงวดที่ร่วมแยกจากคำพยากรณ์ และแยกคำอ่านปี 2570 เป็นการงาน การเงิน ความรัก และสุขภาพ/พลังใจในกล่อง 2x2 (responsive เป็น 1 คอลัมน์บนมือถือ)
- เขียนคำพยากรณ์ในโทนนักโหราศาสตร์ โดยโยงเนื้อหากับพฤติกรรมจากประวัติเลขจริง เช่น เลขที่เลือกซ้ำ/ความหลากหลาย เลขคู่-คี่ ช่วงเลข และเวลาที่เข้าร่วม
- เพิ่มเลขเสริมชะตาเชิงสัญลักษณ์ในส่วนคำพยากรณ์ และระบุว่าเป็นการอ่านเพื่อความบันเทิง ไม่ใช่การรับประกันอนาคตหรือการวินิจฉัยสุขภาพ
- เปลี่ยนสถิติ `Streak ต่อเนื่องสูงสุด` ใน Oracle Wrapped เป็น `เลขที่ตรงหรือใกล้ผล` โดยนับจากผลรางวัลที่ผูก Archive แล้วยืนยันเท่านั้น; แกน PARTICIPATION แสดงจำนวนงวดและเปอร์เซ็นต์การเข้าร่วมแทน
- ปรับแถวประวัติที่ไม่มีผลรางวัลผูกกับ Archive ให้ระบุ `Archive #N • บันทึก [วันที่]` และข้อความ `วันที่เก็บข้อมูล ไม่ใช่วันออกรางวัล`; สถานะเป็น `ยังไม่ผูกผลรางวัล` เพื่อไม่ให้เข้าใจว่า 27 ต.ค. เป็นวันหวยออก
- เพิ่มสถิติ `ถูก 1 หลัก` ในหน้าสรุปผล และรวมหมวดนี้ในตัวกรองประวัติที่ตรง/ใกล้เคียง
- รวมเข้า `main` ผ่าน PR #10 (`Turn Oracle Wrapped into a 2570 horoscope and clarify archive history`) ด้วย squash commit `a8f1a5e4fd0b5a8eb964cebec92dbe2ca275968f`
- Vercel Preview ของ PR #10 รายงานสถานะ Ready ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ


## Hotfix: Admin Dashboard Render Crash (PR #11)

- พบและแก้ JavaScript temporal-dead-zone error ใน `DrawResultPanel`: `handleCancelEdit` อ้าง `resetForm` ก่อน const ถูก initialize ทำให้ Admin Dashboard render ล้มเหลวเมื่อเปิดส่วนบันทึกผล
- ย้ายการประกาศ `resetForm` ขึ้นมาก่อน `handleCancelEdit`; เปลี่ยนเฉพาะลำดับประกาศฟังก์ชัน ไม่มีการเปลี่ยน Firestore schema, rules, collection หรือเอกสารข้อมูล
- รวมเข้า `main` ผ่าน PR #11 ด้วย squash commit `2d40f0e81f86083a48956fdc3ace9b3df7358636`
- Vercel Preview ของ PR #11 รายงาน `Deployment has completed`; Production deployment ของ main ล่าสุดรายงาน `success — Deployment has completed`
- การจับคู่ผลรางวัลที่ยังไม่ผูก Archive ใน PR #9 ยังคงเป็นการเปลี่ยน logic การอ่าน/คำนวณ ไม่ได้ลบหรือเขียนทับ Archive เดิม


## Milestone: Leaderboard Statistics-Only Presentation (PR in progress)

- เอาฉายา/Archetype และคำอธิบายพฤติกรรมการเลือกเลขออกจากการ์ด Top 3
- การ์ด Top 3 แสดงชื่อเล่น/รหัส คะแนนอันดับ จำนวนงวดที่เข้าร่วม และจำนวนครั้งที่ตรงเป๊ะ เฉียด สลับหลัก และถูก 1 หลัก
- ถ้ารายบุคคลยังไม่มีผลรางวัลจาก Archive ที่ยืนยัน จะแสดงสถานะรอผล แทนการแสดงเลข 0 ให้ดูเหมือนผ่านการตรวจแล้ว
- ปรับตารางอันดับให้ใช้คอลัมน์ตัวเลขตรงกับสถิติบนการ์ด และตัดคอลัมน์ฉายา Streak และเลขเด่นออก
- ช่องค้นหาจะค้นหาด้วยชื่อเล่นหรือรหัสพนักงาน ไม่ค้นหาฉายาหรือเลขเด่น
- ไม่เปลี่ยนสูตรคะแนนและไม่แก้ไขข้อมูล Firestore
- อยู่บน branch `feature/leaderboard-statistics-only`; รอ Vercel Preview และ review ก่อน merge


## Milestone: Leaderboard Statistics-Only Presentation

- เอาฉายา/Archetype และคำอธิบายพฤติกรรมการเลือกเลขออกจากการ์ด Top 3
- การ์ด Top 3 แสดงชื่อเล่น/รหัส คะแนนอันดับ จำนวนงวดที่เข้าร่วม และจำนวนครั้งที่ตรงเป๊ะ เฉียด สลับหลัก และถูก 1 หลัก
- ถ้ารายบุคคลยังไม่มีผลรางวัลจาก Archive ที่ยืนยัน จะแสดงสถานะรอผล แทนการแสดงเลข 0 ให้ดูเหมือนผ่านการตรวจแล้ว
- ปรับตารางอันดับให้ใช้คอลัมน์ตัวเลขตรงกับสถิติบนการ์ด และตัดคอลัมน์ฉายา Streak และเลขเด่นออก
- ช่องค้นหาจะค้นหาด้วยชื่อเล่นหรือรหัสพนักงาน ไม่ค้นหาฉายาหรือเลขเด่น
- ไม่เปลี่ยนสูตรคะแนนและไม่แก้ไขข้อมูล Firestore
- รวมเข้า `main` ผ่าน PR #12 (`Show only participation and verified result stats on leaderboard`) ด้วย squash commit `be1dd2f27c414c59094529e0505c1a28ea3c6c1c`
- Vercel Preview ของ PR #12 รายงาน Ready ก่อน merge; Production deployment ของ main เวอร์ชันนี้กำลังตรวจสอบ


## Milestone: Oracle Profile Crash & Participation Count Correction

- แก้สาเหตุหน้า Chapter VI ว่าง: `computeOracleProfile` คำนวณ `forecastOverview`, `forecastSections` และ `closeCount` ไว้ใน personalized object แต่ไม่ได้ส่งกลับเข้า profile; หน้า Chapter VI เรียก `profile.forecastSections.map` จึงเกิด runtime error
- ส่งคืน `forecastOverview`, `forecastSections`, `matchedCount` และ `closeCount` ให้หน้า Oracle ใช้ครบแล้ว และเพิ่ม fallback ป้องกัน Chapter VI กลายเป็นหน้าว่างถ้าข้อมูลคำพยากรณ์ไม่ครบ
- แก้ denominator อัตราเข้าร่วม: งวดปัจจุบันที่ยังเปิดอยู่ไม่ถือเป็นงวดที่พลาดสำหรับผู้ที่ยังไม่ได้เลือก; นับงวดปัจจุบันเพิ่มเฉพาะเมื่อบุคคลนั้นเลือกในงวดปัจจุบันแล้ว
- ตัวอย่าง: 12 งวดที่ปิดแล้วและร่วมครบ 12 งวด = 12/12 (100%); หากเข้าร่วมงวดปัจจุบันเพิ่ม จะเป็น 13/13 (100%); หากพลาดงวดที่ปิดไปแล้วหนึ่งงวด จะสะท้อนเป็น 11/12 หรือ 12/13 ตามการเข้าร่วมงวดปัจจุบัน
- เวลาเฉลี่ยยังคำนวณจาก timestamp ของทุกงวดที่บุคคลนั้นเข้าร่วม หารด้วยจำนวนงวดที่เข้าร่วม; เวลาเร็วสุดใช้ timestamp ที่เร็วที่สุดในประวัติของคนนั้น
- เพิ่ม effect ให้ Oracle ที่เปิดค้างอยู่คำนวณโปรไฟล์ใหม่เมื่อ selections/archives/draw results เปลี่ยนจาก Firestore listener โดยไม่ต้องออกจากหน้าแล้วเข้าใหม่
- `src/App.jsx` ใช้ `onSnapshot(selectionsCol)` จึงรับการเพิ่ม/แก้ไขการเลือกเลขแบบ realtime; งวด 17 ธ.ค. จะถูกรวมเมื่อเจ้าตัวเลือกเลขในงวดนั้น
- รวมเข้า `main` ผ่าน PR #13 (`Fix Oracle blank finale and active-round participation count`) ด้วย squash commit `3e29e4364f940e4c5b2d92a71bdb38fd8e36a8ce`
- Vercel Preview ของ PR #13 รายงาน `Ready` ก่อน merge; Production deployment ของ commit merge กำลังตรวจสอบ

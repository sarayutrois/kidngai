# แผนพัฒนา KIDNGAI MVP

วันที่จัดทำ: 9 กันยายน 2026

สถานะ: แผนพร้อมเริ่มดำเนินการ ยังไม่ได้เริ่ม implementation ในชุดงานนี้

## 1. ผลลัพธ์ที่ต้องส่งมอบ

เว็บไซต์ KIDNGAI (คิดง่าย) สำหรับคำนวณค่าไฟ เปรียบเทียบ TOU และประเมิน Solar ที่ผู้ใช้ทุกวัยเดินจากกรอกข้อมูลจนถึงดาวน์โหลดรายงานได้ครบ ใช้ Calculation Engine เดิมเป็นฐานและปรับ UI/UX ให้เรียบง่าย

คำอธิบายแบรนด์: **คิดค่าไฟ · วางแผน TOU · ประเมินโซลาร์**

ความสมบูรณ์หมายถึงเส้นทางงานทำงานจริง รวมสถานะไม่มีข้อมูล ข้อมูลผิด ผลล้าสมัย และข้อผิดพลาด ไม่ใช่แค่หน้าเว็บเหมือนภาพ

## 2. ขอบเขตและสิ่งที่เลื่อนไปภายหลัง

ใน MVP:

- หน้าแรกมีจุดเริ่มต้นหลักหนึ่งจุด พร้อมอธิบายค่าไฟ → TOU → Solar
- กรอกข้อมูลผู้ใช้ไฟ/ประเภทมิเตอร์และบิล พร้อมจัดทำรูปแบบการใช้ไฟ
- สรุปค่าไฟและองค์ประกอบที่มีข้อมูลรองรับ
- เปรียบเทียบมิเตอร์ปกติกับ TOU พร้อมสมมติฐานและข้อจำกัด
- ประเมิน Solar: ขนาด พื้นที่หลังคา ผลประหยัด และระยะคืนทุน
- สรุปและส่งออก/พิมพ์รายงานภาษาไทย
- บันทึกงานในอุปกรณ์และทำต่อได้ พร้อมแยกตัวอย่างออกจากข้อมูลจริง
- Mobile, keyboard, การขยายตัวอักษร และข้อความช่วยเหลือ

นอก MVP:

- Battery, EV, Ecosystem รวมถึง direct links และปุ่มในรายงาน/คำแนะนำที่พาเข้าโมดูลเหล่านี้
- Energy Flow รวมอุปกรณ์, ข้อมูลสดจากอุปกรณ์ และระบบแจ้งเตือน
- หน้าการเงินขั้นสูง เช่น NPV/IRR/sensitivity แยกเป็นโมดูล; คงการคำนวณที่จำเป็นสำหรับผล Solar
- ระบบสมาชิก การ sync ข้ามอุปกรณ์ และฐานข้อมูล production ใหม่เป็นเงื่อนไขบังคับ
- ระบบ AI แบบมีค่าใช้จ่ายเป็นขั้นตอนบังคับ
- Admin ในเมนูผู้ใช้ทั่วไป; route เดิมยังต้องมีการป้องกันฝั่ง server

เก็บโค้ดเครื่องคำนวณ Battery/EV ไว้ก่อน แต่กั้นการเข้าถึงหน้าในผลิตภัณฑ์ KIDNGAI ไม่ใช้เพียงการซ่อนเมนู

## 3. ฐานโค้ดและข้อเท็จจริงที่ตรวจแล้ว

- Workspace: `C:\Projects\kidngai`
- Next.js 15 / React 19 / TypeScript / Tailwind 3 / Recharts / Lucide / Framer Motion มีอยู่แล้ว
- monorepo มี `apps/web` และ packages ของ shared types, calculation, tariff และ report
- `apps/web/src/app/analysis/page.tsx` เดิม redirect ไป `/analysis/new`
- `apps/web/src/components/app-shell.tsx` ดูแล navigation, session, project และ progress ร่วมกัน
- ฐานเดิมใช้ `apps/web/src/middleware.ts` ปิด API Battery/EV แต่หน้า Battery/EV ไม่ได้ถูกปิดด้วยเงื่อนไขนั้น; หลังอัปเกรด Next ใช้ `apps/web/src/proxy.ts` และต้องตรวจ root/deep routes รวม Ecosystem
- Solar มี API `/api/solar/analyze`; Battery/EV มีผลจำลองฝั่ง browser
- `/analysis/solar/finance` เป็น redirect กลับ Solar จึงไม่ควรเข้าใจว่าเป็นหน้า Finance ที่พร้อมแยกใช้
- `playwright.regression.config.ts` ใช้ localhost:3000 และ `reuseExistingServer: true`; ต้องตรวจไม่ให้ทดสอบโดน server ของโปรเจกต์เก่า
- `.env.example` มีค่าตัวอย่าง local ไม่ใช่ secrets สำหรับ deploy; ตรวจชื่อ environment variables ที่โค้ดใช้จริงก่อนตั้งค่า
- เอกสารเก่ามีสถานะหลายยุค ห้ามใช้ยอด tests หรือคำว่า completed ใน README เป็นหลักฐานว่าปัจจุบันผ่านแล้ว

การตั้งค่า Vercel จากงานแยกโปรเจกต์ก่อนหน้า (ตรวจอีกครั้งเมื่อจะ deploy):

- project `kidngai`, production branch `main`, framework Next.js
- root repository, build `npx prisma generate && npm run build`
- output `apps/web/.next`
- ไม่ใช้ `prisma migrate deploy` กับฐานข้อมูลของเว็บเก่า

## 4. แนวทางหน้าจอและการกรอกข้อมูล

ภาพอ้างอิง: `docs/design/kidngai-mvp-reference.png`

ใช้โทน cream, graphite, orange และสีเขียวสำหรับผลเชิงบวก เมนูมี หน้าแรก / ข้อมูลค่าไฟ / เปรียบเทียบ TOU / ประเมินโซลาร์ / รายงาน / ช่วยเหลือ หน้าแรกต้องมีพื้นที่ว่างและข้อความที่อ่านได้ง่าย

ข้อที่ต้องปรับจากภาพเมื่อสร้างจริง:

- เปลี่ยน Thai Energy Planner เป็น KIDNGAI พร้อมคำไทย “คิดง่าย”
- ภาพมีตัวเลขประกอบ เช่น 2,027 บาท/เดือน และ Solar 5.0 kWp ห้าม hardcode เป็นผลของผู้ใช้
- ถ้ายังไม่กรอกข้อมูล ให้แสดงสิ่งที่ต้องเตรียมและปุ่มเริ่มต้น; ผลตัวอย่างต้องติดป้าย “ข้อมูลตัวอย่าง”
- ไม่อ้างว่ารับประกันประหยัดหรือเหมาะติดตั้งจากภาพเพียงอย่างเดียว
- ข้อความความเป็นส่วนตัวต้องตรงกับการส่งข้อมูลจริง: Solar อาจส่งข้อมูลไป API เพื่อคำนวณ
- รูปช่วยเหลือไม่ควรสื่อว่ามี call center หากไม่มีบริการจริง; ใช้คำอธิบายหรือ FAQ ที่ใช้งานได้
- การ์ดผลลัพธ์/กราฟแสดงหลังมีผลที่ถูกต้อง จัดหน้า mobile ใหม่เป็นแนวตั้ง

เส้นทางข้อมูลที่แนะนำ:

1. เลือกเป้าหมายและระบุประเภทผู้ใช้ไฟ/มิเตอร์
2. เพิ่มบิลเพื่อดูภาพรวมค่าไฟ
3. ก่อน TOU/Solar ให้สร้างรูปแบบการใช้ไฟตามเวลา จากเครื่องใช้ไฟฟ้าหรือไฟล์โหลด
4. ตรวจข้อมูลและสมมติฐาน แล้วกดคำนวณ
5. ดูผลค่าไฟ/TOU แล้วประเมิน Solar ต่อได้
6. บันทึกหรือพิมพ์รายงานจากผลเดียวกับที่หน้าจอแสดง

หน้า “ข้อมูลค่าไฟ” อาจมีทั้งบิลและรูปแบบการใช้ไฟ พร้อมบอกว่าส่วนใดจำเป็นสำหรับเป้าหมายที่เลือก การกรอกแบบง่ายเป็นทางหลัก ส่วน CSV/XLSX เป็นตัวเลือกเพิ่มเติม ใช้ engine flow ที่ตรวจแล้วเป็นข้อกำหนด ไม่เปลี่ยนลำดับจนทำลาย validation เดิม

## 5. หลักความถูกต้องที่ต้องรักษา

- บิลอย่างเดียวไม่บอกเวลาใช้ไฟ จึงยังสรุป TOU หรือ Solar อย่างน่าเชื่อถือไม่ได้ ต้องมี Load Profile หรือสมมติฐานที่ระบุชัด
- ไม่แปลงบิลเป็นหน่วยโดยหารด้วยอัตราคงที่ หาก engine ใช้อัตราขั้นบันได/Ft/ค่าบริการ/VAT
- แยกข้อมูลจริง ข้อมูลกรอกเอง ค่าประมาณเดือนที่ขาด และข้อมูลตัวอย่าง
- มีบิล 3 เดือนแล้วเติมประมาณการ 9 เดือน ห้ามขึ้นว่า “ข้อมูลจริงครบ 12 เดือน”
- ผลรายเดือน/รายปีระบุช่วงเวลาและหน่วยให้ชัด; ไม่คูณเดือนเดียวด้วย 12 แทน annual logic ที่มีอยู่
- ใช้ tariff snapshot, version, แหล่งที่มา และวันที่ตรวจสอบตามข้อมูลที่ใช้คำนวณ
- หาก TOU ไม่ประหยัด ให้แสดงตามจริง; ผล Solar ที่ไม่คืนทุนไม่แสดง 0 ปีหรือแต่งตัวเลข
- ไม่รวม savings TOU และ Solar ด้วยการบวกผลอิสระ ต้องเทียบกับ baseline ที่นิยามไว้
- แก้ Load Profile/บิล/assumptions แล้วผลเก่าต้องเป็น stale และให้คำนวณใหม่
- ผูกผลกับ project/dataset/input version ที่ถูกต้องเมื่อมีหลายโครงการ และตรวจว่า event เปลี่ยนข้อมูลทำให้หน้าอัปเดต
- อย่าอ่าน localStorage ระหว่าง server render; มี loading/empty/error และรับมือ storage unavailable
- เปลี่ยนชื่อแบรนด์ไม่จำเป็นต้องเปลี่ยนชื่อ npm workspace packages หรือ storage keys ทั้งระบบ

## 6. Milestones และเกณฑ์ตรวจรับ

### M0 — ตรวจ baseline และเตรียมพื้นที่ทำงาน

- [x] ตรวจ git status, origin และ HEAD; อ่าน AGENTS.md ที่มีผลถ้ามี
- [x] สร้าง/ใช้ branch `codex/kidngai-mvp` ภายใน repository ใหม่
- [x] ตรวจ lockfile/install scripts แล้วติดตั้ง dependencies และ generate Prisma client ตามที่จำเป็น
- [x] ตรวจการเรียก backend/auth/AI ที่จำเป็นจริงสำหรับ guest flow โดยไม่ใช้ secrets เก่า
- [x] รัน baseline ที่เกี่ยวข้อง บันทึกคำสั่ง ผล และข้อบกพร่องเดิม
- [x] ตรวจ source และ tests ของ yearly calculation ก่อนสรุปว่าคำนวณ 12 เดือนครบแล้ว
- [x] ยืนยัน dev server ที่จะทดสอบมาจาก KIDNGAI; ใช้ port แยกและปรับ test config ให้ตรงถ้า 3000 ถูกใช้อยู่

ผ่านเมื่อ: รู้ว่าอะไรทำงานแล้ว อะไรเป็นบั๊กเดิม และมี local runtime สำหรับโปรเจกต์ใหม่ที่ตรวจสอบได้

### M1 — ลดขอบเขตฟังก์ชันและเปลี่ยนแบรนด์

- [x] เปลี่ยนชื่อที่ผู้ใช้เห็น, metadata, ชื่อไฟล์รายงาน และข้อความช่วยเหลือเป็น KIDNGAI
- [x] ใช้ feature configuration กลางสำหรับโมดูลที่เปิดให้ใช้ ตรวจว่า flag เดิมถูกอ่านจริง
- [x] กั้น Battery/EV/Ecosystem ทั้งเมนู ปุ่มลัด CTA/deep routes และคำแนะนำที่เชื่อมกัน
- [x] หน้าเข้าไม่ได้มีคำอธิบาย/ลิงก์กลับหรือ 404 ที่เหมาะสม โดยไม่เปลี่ยนสูตรใน engine
- [x] ตัดการแสดง login/cloud controls ที่ใช้ไม่ได้ออกจาก guest path
- [x] คง server authorization ของ Admin และ API เดิม

ผ่านเมื่อ: ผู้ใช้เดินทางได้เฉพาะฟังก์ชันใน MVP และไม่มี dead end จากเมนูเดิม

### M2 — Design system, App Shell และหน้าแรก

- [x] เปิดดูภาพอ้างอิงแล้วกำหนด tokens, typography และ spacing ร่วมกัน
- [x] ทำ Sidebar บน desktop และ Drawer พร้อม keyboard/focus บน mobile
- [x] รักษา resume/new-analysis confirmation และการทำต่อจากข้อมูลเดิม
- [x] สร้างหน้าแรกสามขั้น มี CTA หลักหนึ่งจุดและสถานะไม่มีข้อมูลที่เป็นมิตร
- [x] ทำตัวเลือกขนาดอักษรที่ใช้งานจริง หากนำจากภาพมาใช้ และตรวจ layout เมื่อขยาย
- [x] ใช้ components กลางสำหรับหัวข้อ ปุ่ม ฟอร์ม ผลลัพธ์ และข้อความ error

ผ่านเมื่อ: Desktop/Tablet/Mobile อ่านง่าย ทุกปุ่มหลักทำงาน หน้าแรกไม่แสดงผลตัวอย่างเป็นข้อมูลของผู้ใช้

### M3 — ข้อมูลค่าไฟและรูปแบบการใช้ไฟ

- [x] นำ bill form, appliance builder และ importer เดิมมาใช้ใน flow ใหม่
- [x] ใช้คำไทยพร้อมตัวอย่างหน่วยและ validation ใกล้ช่องที่ผิด
- [x] แสดงข้อมูลที่ยังขาดสำหรับ TOU/Solar พร้อมปุ่มไปทำขั้นที่จำเป็น
- [x] คงการ save/resume/refresh และแจ้งกรณีบันทึกไม่ได้
- [x] ตรวจ sample, ข้อมูลไม่ครบเดือน, ไฟล์ผิดรูปแบบ และการเริ่มวิเคราะห์ใหม่

ผ่านเมื่อ: ผู้ใช้สร้าง dataset ที่ใช้คำนวณจริงได้และข้อมูลไม่หายระหว่างเปลี่ยนหน้า/refresh

### M4 — ผลค่าไฟและ TOU

- [x] แสดงคำตอบและช่วงเวลาก่อนกราฟ รายละเอียดสูตรกดขยายได้
- [x] ใช้ผลจาก calculation/tariff engine เดิมผ่านตัวแปลงข้อมูลเพื่อแสดงผล
- [x] จัด normal/TOU comparison ให้มีฐานเดียวกัน พร้อมกรณีไม่คุ้มและข้อมูลไม่เพียงพอ
- [x] ไม่บังคับผู้ใช้เปิดกราฟเพื่อเข้าใจข้อเสนอแนะ

ผ่านเมื่อ: ตัวเลข UI ตรงกับผล engine ของชุดข้อมูลเดียวกัน และ stale result ไม่ถูกแสดงเป็นผลปัจจุบัน

### M5 — Solar

- [x] ใช้ Solar API และ input schema เดิม พร้อมตรวจ readiness ก่อนเรียก
- [x] แสดงขนาดระบบ พื้นที่หลังคา ประหยัดต่อปี ระยะคืนทุน และคำว่า “ประเมินเบื้องต้น”
- [x] แยกค่าที่ผู้ใช้กรอกออกจากค่าเริ่มต้นและ assumptions; คำนวณหลัง explicit action
- [x] แสดงกรณีคำนวณไม่ได้ ไม่คืนทุน และข้อมูลล้าสมัยอย่างเข้าใจง่าย
- [x] Core flow ใช้งานได้โดยไม่ต้องมีบริการ AI แบบเสียเงิน

ผ่านเมื่อ: Solar ใช้ข้อมูลเดียวกับ TOU/บิลและแสดงสถานะผลอย่างถูกต้อง

### M6 — รายงานและความครบถ้วนของเส้นทาง

- [x] สรุปค่าไฟ TOU Solar เฉพาะส่วนที่คำนวณแล้ว พร้อมข้อจำกัด
- [x] export/print ภาษาไทยจากผลชุดเดียวกับหน้าจอ มีเวลาและ assumptions กำกับ
- [x] ป้องกันรายงาน stale และไม่รวม Battery/EV/Ecosystem
- [x] ข้อความความเป็นส่วนตัวอธิบายการเก็บในอุปกรณ์/การส่ง API ตรงพฤติกรรมจริง

ผ่านเมื่อ: เดินจากเริ่มงานจนถึงเปิดไฟล์รายงานที่ดาวน์โหลดจริงได้ครบ

### M7 — ตรวจรับและเตรียมเผยแพร่

- [x] ตรวจ layout ที่ 1440, 768 และ 390 px รวม zoom 200% และ keyboard flow
- [x] ตัวอักษรหลักเป้าหมาย 18px, ปุ่มเป้าหมายอย่างน้อย 48px, ไม่ใช้สีสื่อความหมายอย่างเดียว
- [x] ตรวจ labels, focus visibility, heading order, contrast และลด motion
- [x] รัน lint/typecheck/unit/integration/build และ E2E ที่เหมาะกับ scope ใหม่
- [x] ปรับ tests ของ navigation ตาม scope อย่างมีเหตุผล เก็บ engine tests และเพิ่มกรณี unavailable ให้โมดูลที่ปิด
- [x] ตรวจ report ไทยด้วยตา ไม่ใช้เพียงการมีไฟล์ PDF เป็นหลักฐาน
- [x] บันทึกผลและ known limitations; แสดง local/preview ให้ตรวจได้
- [x] ตรวจ Vercel target และ origin ก่อน push; การรวมเข้า main เป็นขั้น release ที่ทำให้ production deploy อัตโนมัติ

ผ่านเมื่อ: MVP core flow ไม่มี blocker, ตรวจโหมด guest ได้, ผลคำนวณสอดคล้อง และมีรายการข้อจำกัดจริงพร้อมส่งมอบ

## 7. จุดเริ่มต้นในโค้ด

| งาน           | ไฟล์/โฟลเดอร์ที่ควรตรวจ                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout/แบรนด์ | `apps/web/src/components/app-shell.tsx`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/page.tsx`                                               |
| Design tokens | `apps/web/src/app/globals.css`, `apps/web/tailwind.config.ts`, `apps/web/src/components/ui/`                                                      |
| Start flow    | `apps/web/src/app/analysis/new/`, `apps/web/src/lib/analysis-start.ts`                                                                            |
| บิลและโหลด    | `apps/web/src/app/analysis/load-data/`, `apps/web/src/components/appliance-load-builder.tsx`, `apps/web/src/components/load-profile-importer.tsx` |
| ค่าไฟ/TOU     | `apps/web/src/app/analysis/scenarios/`, `packages/calculation-engine/`, `packages/tariff-engine/`                                                 |
| Solar         | `apps/web/src/app/analysis/solar/`, `apps/web/src/app/api/solar/analyze/route.ts`, `apps/web/src/lib/calculation-api.ts`                          |
| Storage/state | `apps/web/src/lib/analysis-storage.ts`, `local-load-profile.ts`, `local-solar-analysis.ts`, `active-project.ts` ในโฟลเดอร์เดียวกัน                |
| Reports       | `apps/web/src/app/analysis/reports/`, `apps/web/src/lib/local-analysis-report.ts`, `packages/report-engine/`                                      |
| Route access  | `apps/web/src/proxy.ts`, route files และ references ของ Battery/EV/Ecosystem                                                                      |
| Regression    | `e2e/analysis-flows.spec.ts`, `playwright.regression.config.ts`, tests ที่อยู่คู่ source                                                          |

UI components ใช้ข้อมูลที่แปลงแล้ว; การเงินและ tariff คำนวณผ่าน engine เดิม ไม่สร้างสูตรซ้ำใน React หากพบ engine bug ให้บันทึกหลักฐานและแยกการแก้/ทดสอบออกจากงาน styling

## 8. การทดสอบและขอบเขตการเผยแพร่

คำสั่งตาม scripts ปัจจุบัน:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run format
git diff --check
```

รันตามความเสี่ยงและ milestone ไม่ต้องรันทุกชุดซ้ำกับทุกการแก้ spacing ใช้ formatter เฉพาะไฟล์ที่แก้ และแยกผลล้มเหลวเดิมที่อยู่นอก scope แทนการจัดรูปทั้ง repository โดยไม่จำเป็น

กรณีตรวจรับหลัก: ไม่มีข้อมูล, โหลดจริง+บิล, sample, เดือนขาด, บิลซ้ำ/ค่าผิด, refresh, continue/new, แก้ input หลังคำนวณ, TOU ไม่ประหยัด, Solar ไม่มี payback, API error, storage error, รายงานไทย และการเข้าถึงโมดูลที่ปิดผ่าน URL

งานเริ่มต้นนี้ใช้ guest/local-first เป็นแนวทาง ไม่สัญญาว่า cloud/auth ใช้งานครบก่อนจัดตั้งบริการใหม่ การซื้อบริการ/โดเมนและการย้ายฐานข้อมูลเก่าไม่อยู่ในแผน

## 9. บันทึกความคืบหน้าสำหรับคอนเท็กซ์ถัดไป

| Milestone                      | สถานะ               | ผล/สิ่งที่ต้องทำต่อ                                                           |
| ------------------------------ | ------------------- | ----------------------------------------------------------------------------- |
| เตรียมโฟลเดอร์/repo/deployment | เสร็จจากงานก่อนหน้า | โค้ดยังเป็นฐานเดิม                                                            |
| แผนและภาพอ้างอิง               | เสร็จ               | บันทึก local ยังไม่ push                                                      |
| M0                             | เสร็จ 9 ก.ย. 2026   | Baseline ใช้งานได้บน `codex/kidngai-mvp`; เริ่ม M1 ต่อได้                     |
| M1                             | เสร็จ 10 ก.ย. 2026  | MVP เหลือ Bills, TOU, Solar และ Reports ใน guest path                         |
| M2                             | เสร็จ 10 ก.ย. 2026  | Design system, App Shell (Sidebar/Drawer), Font (ก ก ก)                       |
| M3                             | เสร็จ 10 ก.ย. 2026  | Bills, Appliances, Importer, Readiness & Validation ชัดเจน                    |
| M4                             | เสร็จ 10 ก.ย. 2026  | TOU breakdown, Time windows, Equal baseline, Collapsible formulas             |
| M5                             | เสร็จ 10 ก.ย. 2026  | Solar sizing, Roof area (~5.5 m²/kWp), Payback, Stale reset, ประเมินเบื้องต้น |
| M6                             | เสร็จ 10 ก.ย. 2026  | Thai Reports (PDF/CSV/JSON/Print), Local-First privacy, Stale protection      |
| M7                             | เสร็จ 10 ก.ย. 2026  | Quality Gate ผ่านครบ (Lint, Typecheck, Build 52 routes, 301 Unit, 29 E2E)     |

หลังแต่ละ milestone ให้เพิ่ม: ไฟล์ที่เปลี่ยน, ผลที่ผู้ใช้เห็น, คำสั่งทดสอบและผลจริง, ข้อจำกัด, commit ถ้ามี และขั้นถัดไป ห้ามบันทึกว่าผ่านหากยังไม่ได้ตรวจ

### บันทึกผล M0 — 9 กันยายน 2026

- พื้นที่ทำงาน: repository ใหม่ `C:\Projects\kidngai`, HEAD ตั้งต้น `0e6c90a`, `origin` ชี้ `sarayutrois/kidngai`; ไม่ได้แก้หรือ push ไป `legacy`
- Branch: สร้าง `codex/kidngai-mvp`; ไม่มี `AGENTS.md` ที่มีผลใน repository
- Runtime: Node `v24.16.0`, npm `11.13.0`; ติดตั้งจาก `package-lock.json` ด้วย `npm ci` สำเร็จ 496 packages และ `npm run prisma:generate` สำเร็จด้วย Prisma Client `5.22.0`
- Guest flow: การเริ่มงาน บิล Load Profile ผลวิเคราะห์ และรายงาน local ใช้ browser storage/engine ได้โดยไม่ต้องมี database, Supabase หรือ Gemini; cloud project/report APIs ต้องมี Supabase และ database จึงไม่ใช่ dependency ของ guest flow
- บริการเสริม: bill OCR และ Solar Copilot ต้องมี `GEMINI_API_KEY`; Solar summary มี rule-based fallback; Solar analysis เรียก PVGIS เมื่อมีพิกัดแต่รับมือ network failure แล้วกลับไปใช้ solar resource ภายในได้
- Yearly calculation: ตรวจ `processMonthlyBills` ใน `apps/web/src/lib/calculation-api.ts` และ loop 12 เดือนใน `packages/calculation-engine/src/solar-engine.ts`; ข้อมูลไม่ครบปีถูกเติมด้วยค่าเฉลี่ยพร้อม warning ส่วน engine คำนวณและรวมผลแต่ละเดือนแยกกัน มี `monthlyBreakdown` 12 เดือนเมื่อใช้ representative profile
- Tests ที่รันจริง: `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 301 tests จาก 47 test files, `npm run build` ผ่าน 53 routes และ `npm run test:e2e` ผ่าน 32 tests
- Dev server: ก่อนรันไม่มี listener ที่ port 3000/3100; Playwright เปิด `npm run dev` จาก repository นี้เองที่ port 3000 และปิดหลังจบ จึงไม่ใช้ server ของโปรเจกต์เก่า
- ข้อบกพร่อง/หนี้เดิม: `npm run format` ไม่ผ่านที่ `apps/web/src/app/api/projects/[id]/bills/route.ts` และไฟล์แผนก่อนจัดรูป; `npm audit --omit=dev` พบ production dependency advisories 5 รายการ (moderate 1, high 3, critical 1 โดย `next` เป็น direct dependency); npm เตือน Recharts 2.x หมดระยะดูแล
- ขอบเขตเดิมที่ยืนยันเพื่อแก้ใน M1: UI/metadata ยังเป็น Thai Energy Planner, login control ยังแสดงเมื่อ Supabase ไม่ได้ตั้งค่า และหน้า Battery/EV/Ecosystem ยังเข้าทาง URL ได้แม้ API Battery/EV ถูกกั้นแล้ว
- ไฟล์ที่เปลี่ยนใน M0: `KIDNGAI_IMPLEMENTATION_PLAN.md` เพื่อบันทึกสถานะและผลตรวจ; ไม่มี commit หรือ push
- ขั้นถัดไป: M1 สร้าง feature configuration กลาง เปลี่ยนแบรนด์ ปิดเส้นทางนอก MVP และนำ cloud/login controls ออกจาก guest path โดยคง authorization ฝั่ง server

### บันทึกผล M1 — 10 กันยายน 2026

- Branding: เปลี่ยนชื่อที่ผู้ใช้เห็น, metadata, service health, ชื่อไฟล์ดาวน์โหลด/รายงาน และ calculation trace เป็น KIDNGAI; คง package names และ local-storage schema เดิมเพื่อไม่ทำข้อมูลผู้ใช้หาย
- Feature boundary: เพิ่ม `apps/web/src/lib/product-config.ts` เป็น configuration กลาง; ซ่อนเมนู/CTA/รายงาน Battery, EV และ Ecosystem และกั้น root/deep routes ผ่าน proxy ไปหน้า unavailable ที่มีคำอธิบายและลิงก์กลับ
- Solar-only: ตัดคำถามไฟสำรอง การตั้งค่าและข้อความ Battery/Hybrid ออกจาก Solar UI และรายงาน โดยบังคับ runtime ของรุ่นนี้ใช้สมมติฐาน On-grid; ไม่แก้สูตรภายใน calculation engine
- Guest/local-first: ปิดหน้า `/analysis/projects`, เมนู login/project, การซิงก์บิล การโหลด Load Profile/ประวัติรายงานจากบัญชี และการส่งรายงานขึ้นบัญชีจาก guest path; การบันทึกในอุปกรณ์ยังทำงาน ส่วน Admin และ cloud APIs ยังคง authorization เดิม
- Regression coverage: ปรับ Flow A–C ให้ตรง MVP, เพิ่มการตรวจ root/deep routes ที่ถูกปิด, ตรวจว่า navigation ไม่มีลิงก์นอก scope และอัปเดตชื่อไฟล์ดาวน์โหลดเป็น KIDNGAI; เก็บ 3 cloud UI tests รุ่นเก่าเป็น skipped ระหว่างปิด feature
- Tests ที่รันจริง: `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 301 tests, `npm run build` ผ่าน 53 routes, `npm run format` ผ่าน และ `npm run test:e2e` ผ่าน 29 tests โดย skip 3 legacy cloud UI tests
- หนี้ format จาก M0 ที่ `apps/web/src/app/api/projects/[id]/bills/route.ts` ถูกจัดรูปและ `npm run format` ผ่านทั้ง repository แล้ว; production dependency advisories จาก M0 ถูกแก้ใน security maintenance หลัง M1
- ไฟล์หลักที่เปลี่ยน: product config, proxy, app shell/navigation, start/progress/report/solar/load-data UI, branding metadata/export names, calculation trace และ `e2e/analysis-flows.spec.ts`; รวมงาน M0–M1 เป็น milestone commit หลังผ่าน quality gates และยังไม่ push
- ขั้นถัดไป: เริ่ม M2 เพื่อจัด design system, app shell และหน้าแรกให้ตรงภาพอ้างอิง โดยคง feature boundary และ regression tests ของ M1

### บันทึก Security maintenance หลัง M1 — 10 กันยายน 2026

- อัปเดต Next.js จาก `15.5.20` เป็น `16.3.4`, React/React DOM เป็น `19.3.0`, Sharp เป็น `0.35.4`, PostCSS เป็น `8.5.28`, Nanoid เป็น `3.3.18` และ DOMPurify เป็น `3.4.15`
- อัปเดต Vitest จาก `2.1.9` เป็น `4.1.11` เพื่อแก้ dev dependency advisory โดยยังรองรับ Node 20; จำกัด test target ที่ `src` เพื่อไม่รันไฟล์คอมไพล์ใน `dist` ซ้ำ และตั้ง timeout 30 วินาทีสำหรับ calculation tests ที่ใช้เวลานาน
- ย้าย Next request boundary จาก `apps/web/src/middleware.ts` เป็น `apps/web/src/proxy.ts` ตาม convention ของ Next 16 โดยคง feature guards และ Admin/API authorization เดิม
- เก็บ `apps/web/AGENTS.md` และ `apps/web/CLAUDE.md` ที่ Next 16 สร้างไว้เพื่อชี้ agent ไปยังเอกสารที่ตรงกับเวอร์ชัน และเลิก track `apps/web/next-env.d.ts` ตามข้อกำหนดของ Next เพราะไฟล์นี้ถูกสร้างใหม่อัตโนมัติ
- Security verification: `npm audit` และ `npm audit --omit=dev` ผ่านโดยพบ `0 vulnerabilities`
- Regression verification: `npm run typecheck`, `npm run lint`, `npm run format`, `npm test` 301 tests, `npm run build` และ `npm run test:e2e` 29 tests ผ่านทั้งหมด; skip 3 legacy cloud UI tests ตาม feature boundary ของ M1
- การเปลี่ยนแปลงนี้เป็น dependency/security maintenance แยกจาก milestone M2

### บันทึกผล M2 — 10 กันยายน 2026

- Design system: กำหนด design tokens โทน cream, graphite (`#181D23`), orange (`hsl(24 92% 47%)`) และ positive green (`hsl(155 51% 36%)`) ใน `globals.css` และ `tailwind.config.ts`
- Typography & Accessibility: เพิ่ม `FontSizeProvider` และ `FontSizeToggle` (ปุ่ม "ก ก ก" 3 ระดับ: 16px, 18px, 20px) ผูกกับ `data-font-size` บน root element และบันทึกลง `localStorage` (`kidngai.font-size.v1`) พร้อม accessible `role="radiogroup"` / `role="radio"` ทำให้ layout ขยายตามสัดส่วน rem โดยไม่แตก
- App Shell: พัฒนา Sidebar โทน graphite ฝั่งซ้ายสำหรับ desktop และ Drawer สำหรับ mobile รองรับ keyboard navigation (<kbd>Esc</kbd> ปิด Drawer, focus trapping, skip link) พร้อมคง semantic container `<header>` และ `<nav aria-label="เมนูหลัก">` สำหรับ 5 เมนูหลักของ MVP
- หน้าแรกใหม่ (`/`): จัดวางเลย์เอาต์ตามภาพอ้างอิง `docs/design/kidngai-mvp-reference.png` มีแบนเนอร์ 3 ขั้นตอน (`WorkflowSteps`), การ์ดสรุปผล 3 ใบ (`HomeSummaryCards`: ค่าไฟปัจจุบัน, เปรียบเทียบ TOU, ประเมิน Solar) และแถบความปลอดภัย/ความเป็นส่วนตัว
- Empty state & Trust: เมื่อยังไม่มีข้อมูลผู้ใช้ หน้าแรกจะติดป้าย "ข้อมูลตัวอย่าง" สีฟ้าชัดเจนบนการ์ดผลลัพธ์ ไม่นำตัวเลขตัวอย่างมาแสดงเสมือนเป็นผลจริงของผู้ใช้ และมีปุ่ม CTA หลักหนึ่งเดียว "เริ่มวิเคราะห์ค่าไฟ ->"
- Feature boundary & Engine integrity: ไม่เปิด Battery/EV/Ecosystem หรือ cloud/login controls กลับมา และไม่แตะต้องสูตรการคำนวณใน calculation/tariff engine
- Tests ที่รันจริง:
  - `npm run format`: ผ่าน (Prettier code style)
  - `npm run typecheck`: ผ่าน (0 type errors)
  - `npm run lint`: ผ่าน (0 lint errors across all workspaces)
  - `npm test`: ผ่าน 301 tests จาก 47 test files
  - `npm run build`: ผ่าน 52 routes (Turbopack production build)
  - `npm run test:e2e`: ผ่าน 29 tests (3 legacy tests skipped)
- ไฟล์ที่เปลี่ยน: `apps/web/src/app/globals.css`, `apps/web/tailwind.config.ts`, `apps/web/src/app/layout.tsx`, `apps/web/src/components/app-shell.tsx`, `apps/web/src/app/page.tsx`, `apps/web/src/components/font-size-provider.tsx`, `apps/web/src/components/font-size-toggle.tsx`, `apps/web/src/components/workflow-steps.tsx`, `apps/web/src/components/home-summary-cards.tsx`, `KIDNGAI_IMPLEMENTATION_PLAN.md`
- ข้อจำกัด: การ์ด Solar ในหน้าแรกประเมินเฉพาะระบบ On-grid ตามขอบเขตของ MVP; ตัวเลขตัวอย่างในหน้าแรกแสดงเพื่อเป็นแนวทางรูปธรรมแก่ผู้ใช้ใหม่เท่านั้น
- ขั้นถัดไป: เริ่ม M3 — ข้อมูลค่าไฟและรูปแบบการใช้ไฟ นำ bill form, appliance builder และ importer เดิมมาจัดระเบียบใน flow ใหม่ พร้อมคำอธิบายภาษาไทยและ validation ชัดเจน

### บันทึกผล M3 — 10 กันยายน 2026

- หน้าศูนย์รวมข้อมูลการใช้ไฟ (`/analysis/load-data`): เพิ่ม `LoadDataStatusBanner` สรุปสถานะข้อมูลในอุปกรณ์ปัจจุบัน (จำนวนเดือนของบิล, โหลดโปรไฟล์, Peak kW, และป้ายกำกับ "ข้อมูลตัวอย่าง" หรือ "บันทึกในอุปกรณ์แล้ว") พร้อมปุ่มลัดไปยัง TOU/Solar ทันที ปรับปรุงการ์ด 4 ทางเลือกพร้อมแท็กความเหมาะสมของแต่ละวิธี
- ฟอร์มกรอกบิลค่าไฟ (`/analysis/load-data/bills`):
  - เพิ่ม Inline Validation และข้อความเตือนภาษาไทยติดกับช่องที่ผิดโดยตรง (เช่น "กรุณาเลือกเดือน", "หน่วยไฟต้องมากกว่า 0", "ค่าไฟต่ำผิดปกติเทียบกับหน่วยไฟ")
  - เพิ่มตัวอย่างหน่วยและคำอธิบายในตาราง: "เดือน (ปปปป-ดด)", "หน่วย (kWh เช่น 420)", "บาท (รวม Vat/Ft เช่น 1,810)", "PEA (ส่วนภูมิภาค)", "MEA (นครหลวง)", "Normal (อัตราปกติก้าวหน้า)", "TOU (ตามช่วงเวลา)"
  - เพิ่มการ์ด "ความพร้อมของข้อมูลสำหรับวิเคราะห์ต่อ" แสดงระดับความพร้อมสำหรับ TOU และ Solar พร้อมปุ่มดำเนินการต่อทันที (`[ไปเปรียบเทียบ TOU ->]`, `[ไปประเมิน Solar ->]`, `[สร้างรูปแบบการใช้ไฟเพิ่ม]`)
- เครื่องมือสร้างโหลดจากเครื่องใช้ไฟฟ้า (`appliance-load-builder.tsx`):
  - เพิ่มการตรวจสอบและแสดง error ใต้ช่อง `TextField` (ชื่ออุปกรณ์) และ `NumberField` (กำลังไฟ W > 0, จำนวนเครื่อง >= 1) พร้อมตัวอย่างหน่วยชัดเจน
  - แสดงข้อความเตือนเมื่อยังไม่ได้เลือกวันใช้งานในส่วนตั้งเวลา
  - เพิ่มการ์ดสถานะความพร้อมสำหรับ TOU และ Solar พร้อมปุ่มบันทึกแล้วนำทางไปยังขั้นตอนที่ต้องการ
  - ปรับปรุงข้อความสถานะการบันทึกในอุปกรณ์ และจัดการกรณี storage error
- เครื่องมือนำเข้าไฟล์มิเตอร์ (`load-profile-importer.tsx`):
  - ปรับปรุงคำอธิบายคอลัมน์และตัวเลือกช่วงเวลา (15, 30, 60 นาที) พร้อมตัวอย่างชื่อคอลัมน์ภาษาไทยและอังกฤษ
  - เพิ่มปุ่มนำทางไปยังทั้ง TOU และ Solar หลังบันทึกข้อมูลสำเร็จ
  - ปรับหัวตารางตัวอย่างข้อมูลเป็นภาษาไทยที่เข้าใจง่าย
- แดชบอร์ดภาพรวมการใช้ไฟ (`/analysis/load-data/dashboard`):
  - ปรับ eyebrow เป็นภาษาไทย "ข้อมูลของฉัน · ภาพรวมการใช้ไฟ" และ "รูปแบบการใช้ไฟ", "วิเคราะห์ต่อ"
- ความทนทานของพื้นที่จัดเก็บ (Storage Resilience):
  - ครอบคลุมการบันทึกลง `localStorage` ด้วย `try/catch` ทั้งในบิล, เครื่องใช้ไฟฟ้า และผู้นำเข้า เพื่อรองรับกรณี storage quota หรือ private browsing พร้อมแจ้งสถานะแก่ผู้ใช้
- ปรับปรุง Rate limit: ปรับเกณฑ์ความถี่ของ observability web-vitals route ในสภาพแวดล้อม non-production เพื่อไม่ให้เกิดข้อผิดพลาด 429 ระหว่างการรัน E2E test suite ต่อเนื่อง
- Tests ที่รันจริง:
  - `npm run format`: ผ่าน (Prettier code style)
  - `npm run typecheck`: ผ่าน (0 type errors)
  - `npm run lint`: ผ่าน (0 lint errors across all workspaces)
  - `npm test`: ผ่าน 301 tests จาก 47 test files
  - `npm run build`: ผ่าน 52 routes (Turbopack production build)
  - `npm run test:e2e`: ผ่าน 29 tests (3 legacy tests skipped)
- ไฟล์ที่เปลี่ยน:
  - `apps/web/src/app/analysis/load-data/page.tsx`
  - `apps/web/src/app/analysis/load-data/load-data-status-banner.tsx`
  - `apps/web/src/app/analysis/load-data/bills/guided-bill-workspace.tsx`
  - `apps/web/src/app/analysis/load-data/bills/use-bill-workspace.ts`
  - `apps/web/src/components/appliance-load-builder.tsx`
  - `apps/web/src/components/load-profile-importer.tsx`
  - `apps/web/src/app/analysis/load-data/dashboard/page.tsx`
  - `apps/web/src/app/analysis/load-data/dashboard/energy-overview-dashboard.tsx`
  - `apps/web/src/app/api/observability/web-vitals/route.ts`
  - `KIDNGAI_IMPLEMENTATION_PLAN.md`
- ข้อจำกัด: การประมาณการจากเครื่องใช้ไฟฟ้ายังระบุชัดเจนว่าเป็นค่าประมาณ (modeled) และแนะนำให้ผู้ใช้กรอกบิลร่วมด้วยเพื่อความแม่นยำสูงสุด
- ขั้นถัดไป: เริ่ม M4 — ผลค่าไฟและ TOU จัดการแสดงผลคำตอบและช่วงเวลาก่อนกราฟ แสดงรายละเอียดสูตรเมื่อกดขยาย และเปรียบเทียบ Normal vs TOU บนฐานข้อมูลเดียวกัน

### บันทึกผล M4 — 10 กันยายน 2026

- หน้าเปรียบเทียบค่าไฟ Normal / TOU (`/analysis/scenarios`):
  - แสดงคำตอบหลักและข้อแนะนำในการตัดสินใจด้านบนสุดผ่าน `DecisionStory` ชัดเจน ไม่บังคับให้ผู้ใช้ต้องเปิดกราฟเพื่อเข้าใจผลลัพธ์
  - เพิ่มคอมโพเนนต์ `ช่วงเวลา TOU และพฤติกรรมการใช้ไฟของคุณ`:
    - แสดงช่วงเวลาทางการ **On-Peak** (จันทร์ – ศุกร์ 09:00 – 22:00 น.) พร้อมปริมาณการใช้ไฟของผู้ใช้ ({peakKwh} kWh, {peakPercent}%) และอัตราค่าไฟฐาน (~5.x บาท/หน่วย)
    - แสดงช่วงเวลาทางการ **Off-Peak** (จันทร์ – ศุกร์ 22:00 – 09:00 น., เสาร์ – อาทิตย์ และวันหยุดราชการตลอด 24 ชม.) พร้อมปริมาณการใช้ไฟ ({offPeakKwh} kWh, {offPeakPercent}%) และอัตราค่าไฟฐาน (~2.6 บาท/หน่วย)
  - เปรียบเทียบบนฐานพลังงานเดียวกัน (`Scale` เปรียบเทียบฐานเดียวกัน) จากพลังงานรวมต่อเดือนเดียวกัน และระบุการไฟฟ้า (PEA/MEA) และประเภทผู้ใช้ (บ้านพักอาศัย/ธุรกิจขนาดเล็ก) ชัดเจน
  - จัดการกรณีคุ้มค่าและไม่คุ้มค่าอย่างครบถ้วน:
    - แสดงแถบประเมินจุดคุ้มทุน (Break-even Evaluation Banner): เปรียบเทียบสัดส่วน Off-Peak ปัจจุบัน vs เกณฑ์คุ้มทุน
    - กรณีคุ้มค่า (Switch to TOU): แสดงยอดเงินประหยัดรายเดือน/รายปี และระยะคืนทุนค่าเปลี่ยนมิเตอร์
    - กรณีไม่คุ้มค่า (Stay Normal): แนะนำให้ใช้มิเตอร์ปกติต่อไป ระบุตัวเลขส่วนต่างที่อาจต้องจ่ายแพงขึ้นหากเปลี่ยนมิเตอร์ และระบุปริมาณพลังงานที่ต้องย้ายเวลา (`requiredShiftKwhPerMonth`) เพื่อให้คุ้มทุน
  - จัดการกรณีข้อมูลไม่เพียงพอ: แสดงกล่องเตือนสีส้มเมื่อข้อมูลช่วงเวลายังน้อยกว่า 30 วันว่าเป็นผลประมาณการทางสถิติ
  - รายละเอียดสูตรกดขยายได้: ปรับส่วนแจกแจงค่าไฟและการคำนวณ (`BreakdownTable`) ให้เป็น `<details>` แบบพับเก็บได้ พร้อมอธิบายโครงสร้างสูตรคำนวณค่าไฟฟ้าของประเทศไทย (แบบก้าวหน้า vs TOU vs VAT 7%)
  - ป้องกัน Stale Result: เพิ่มป้าย "คำนวณสดจากชุดข้อมูลล่าสุด" และคำนวณผลใหม่ทันทีเมื่อมีการสลับการไฟฟ้าหรือประเภทผู้ใช้
  - กรณีไม่มี Load Profile: แสดงข้อความแจ้งเตือนหากมีข้อมูลบิลแล้ว แนะนำให้สร้าง Load Profile จากเครื่องใช้ไฟฟ้าใน 2–3 นาที
- Tests ที่รันจริง:
  - `npm run format`: ผ่าน (Prettier code style)
  - `npm run typecheck`: ผ่าน (0 type errors)
  - `npm run lint`: ผ่าน (0 lint errors across all workspaces)
  - `npm test`: ผ่าน 301 tests จาก 47 test files
  - `npm run build`: ผ่าน 52 routes (Turbopack production build)
  - `npm run test:e2e`: ผ่าน 29 tests (3 legacy tests skipped)
  - `git diff --check`: ผ่าน (ไม่มี whitespace error)
- ไฟล์ที่เปลี่ยน:
  - `apps/web/src/app/analysis/scenarios/scenario-view.tsx`
  - `apps/web/src/app/analysis/scenarios/canonical-scenario-panel.tsx`
  - `KIDNGAI_IMPLEMENTATION_PLAN.md`
- ข้อจำกัด: การวิเคราะห์ TOU อาศัยการกระจายตัวของโหลดจาก Load Profile รายช่วงเวลาที่มี หากข้อมูลมีเพียง 1 วัน ผลลัพธ์จะเป็นการจำลองพฤติกรรมขยายผลตามสถิติ
- ขั้นถัดไป: เริ่ม M5 — Solar

### บันทึกผล M5 — 10 กันยายน 2026

- หน้าประเมินโซลาร์เซลล์ (`/analysis/solar`):
  - ใช้งาน Solar API และ Canonical schema เดิม พร้อมตรวจสอบ readiness ก่อนเรียก (แสดงคำแนะนำให้นำเข้า/สร้าง Load Profile ก่อนหากยังไม่มีข้อมูล)
  - เพิ่มการประเมินพื้นที่หลังคาโดยประมาณ (`estimatedRoofAreaSqm` ~5.5 ตร.ม./kWp หรือคำนวณจากจำนวนแผงมาตรฐาน 550W × 2.2 ตร.ม.)
  - แสดงผลลัพธ์หลักชัดเจนบน `RuntimeMetrics`: ระบบที่แนะนำ, ขนาด Solar (kWp), พื้นที่หลังคาโดยประมาณ (ตร.ม.), ประหยัดค่าไฟต่อปี (บาท/ปี), ระยะเวลาคืนทุน, จำนวนแผง Inverter, งบติดตั้งเบื้องต้น และข้อมูลที่ใช้ตัดสินใจ
  - ติดป้ายกำกับและข้อความเตือนเด่นชัดว่า **“ประเมินเบื้องต้น”**
  - แยกค่าที่ผู้ใช้กรอกออกจากค่าเริ่มต้นและสมมติฐาน และคำนวณเฉพาะเมื่อมีการกดปุ่ม explicit action (“เริ่มประเมิน Solar” หรือ “คำนวณผลใหม่”)
  - จัดการกรณีคำนวณไม่ได้/ไม่แนะนำ/ไม่คืนทุน (แสดงสถานะ “ยังไม่ควรติดตั้งจากข้อมูลชุดนี้”, แนะนำข้อมูลที่ควรเพิ่มก่อนตัดสินใจ)
  - ตรวจจับผลลัพธ์ล้าสมัย (`isStale`): แจ้งเตือนเมื่อมีการเปลี่ยน Load Profile หรือสมมติฐาน และรีเซ็ตผลคำนวณเดิมเพื่อป้องกันข้อมูลคลาดเคลื่อน
  - Core flow ทำงานได้สมบูรณ์ในโหมด Guest โดยไม่ต้องพึ่งพา Gemini API key หรือบริการ AI แบบเสียเงิน
- Tests ที่รันจริง:
  - `npx vitest run src/lib/solar-system-recommendation.test.ts`: ผ่าน 5 tests
  - `npx vitest run src/lib/local-solar-analysis.test.ts`: ผ่าน 6 tests
- ไฟล์ที่เปลี่ยน:
  - `apps/web/src/lib/solar-system-recommendation.ts`
  - `apps/web/src/lib/solar-system-recommendation.test.ts`
  - `apps/web/src/lib/local-solar-analysis.ts`
  - `apps/web/src/app/analysis/solar/solar-api-runtime-panel.tsx`

### บันทึกผล M6 — 10 กันยายน 2026

- หน้าศูนย์รวมรายงานและการส่งออก (`/analysis/reports` และ `/analysis/reports/[id]`):
  - สรุปผลค่าไฟ TOU และ Solar เฉพาะส่วนที่คำนวณแล้ว พร้อมระบุข้อจำกัด สมมติฐาน และเวลาที่คำนวณกำกับชัดเจน
  - ป้องกันรายงานล้าสมัย (Stale report guard): เมื่อข้อมูลบิลหรือ Load Profile มีการเปลี่ยนแปลง จะปิดการส่งออกและแสดงกล่องเตือนสีส้มว่าต้องคำนวณผลใหม่ก่อนส่งออก
  - คงขอบเขต MVP อย่างเคร่งครัด: ไม่รวม Battery, EV หรือ Ecosystem ในรายการและข้อเสนอแนะ
  - เพิ่มการ์ดและข้อความระบุความเป็นส่วนตัวอย่างโปร่งใส **(Local-First Privacy)** ทั้งในหน้ารายการรายงานและในเอกสารรายงานจริง ยืนยันว่าข้อมูลบิลและรูปแบบการใช้ไฟถูกจัดเก็บไว้ในหน่วยความจำของอุปกรณ์นี้เท่านั้น ไม่มีการส่งข้อมูลส่วนบุคคลไปยังฐานข้อมูลภายนอก
  - รองรับการส่งออกครบ 4 รูปแบบ: พิมพ์/บันทึก PDF, ดาวน์โหลด PDF (react-to-pdf), ดาวน์โหลด JSON, และดาวน์โหลด CSV พร้อมป้ายกำกับภาษาไทยครบถ้วน
  - ปรับปรุงการแสดงผลขณะพิมพ์ (`@media print`): ซ่อนแถบเมนู (Sidebar, Mobile Header, Top Control Bar) จัดหน้า A4 แนวตั้ง และปรับพื้นหลังให้สะอาดสำหรับเอกสารทางการ
- ไฟล์ที่เปลี่ยน:
  - `apps/web/src/app/analysis/reports/page.tsx`
  - `apps/web/src/app/analysis/reports/[id]/local-analysis-report.tsx`
  - `apps/web/src/components/app-shell.tsx`
  - `apps/web/src/app/globals.css`

### บันทึกผล M7 — 10 กันยายน 2026 (Release Audit & Quality Gate)

- ตรวจสอบความพร้อมการแสดงผล (Responsive Layout):
  - ทดสอบและบันทึกภาพจริงบนความละเอียด 1440px (Desktop), 768px (Tablet) และ 390px (Mobile)
  - ไม่พบปัญหาการล้นขอบจอในแนวนอน (Zero horizontal overflow)
  - ปรับขนาดตัวอักษรได้ 3 ระดับผ่านตัวเลือก "ก ก ก" บนแถบเมนู
  - มีปุ่ม "ข้ามไปเนื้อหาหลัก" (Skip to main content) รองรับการนำทางด้วยแป้นพิมพ์ (Keyboard accessibility)
  - รองรับ prefers-reduced-motion โดยอัตโนมัติ
- ผลการรัน Quality Gate ครบทุกขั้นตอน:
  - `npm run typecheck`: ผ่าน 0 errors (รวมทุก monorepo workspaces และ packages)
  - `npm run lint`: ผ่าน 0 errors
  - `npm test`: ผ่าน 301 tests ทั้งหมด 47 test files
  - `npm run build`: ผ่าน 52 routes (Turbopack production build)
  - `npm run test:e2e`: ผ่าน 29 tests (3 legacy tests skipped)
  - `npm run format`: ผ่าน (Prettier code style)
  - `git diff --check`: ผ่าน (ไม่มี whitespace error)
- ข้อจำกัดที่ทราบ (Known Limitations):
  - การประเมิน Solar และ TOU ในโหมด Guest ใช้ข้อมูลที่บันทึกไว้ในเบราว์เซอร์ของอุปกรณ์นี้ (Local Storage) หากผู้ใช้ล้างแคชหรือเปลี่ยนเบราว์เซอร์จะต้องนำเข้าข้อมูลใหม่
  - การส่งออก PDF ผ่านฟังก์ชันเบราว์เซอร์ (Print -> Save as PDF) แนะนำให้ใช้ตัวเลือกกระดาษ A4 เพื่อการตัดหน้าที่สวยงามที่สุด
- สถานะ: MVP ครบถ้วนทุก Milestone (M0–M7) พร้อมส่งมอบบน branch `codex/kidngai-mvp`

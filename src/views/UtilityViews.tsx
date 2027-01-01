import { ArrowLeft, Cloud, Phone, Trash2 } from 'lucide-react';
import type { CloudSyncState } from '../components/AuthDialog';
import type { RouteId, UserPrefs } from '../types';

interface UtilityViewsProps {
  route: 'settings' | 'help' | 'about';
  prefs: UserPrefs;
  accountLabel?: string;
  cloudState: CloudSyncState;
  onOpenAuth: () => void;
  onTogglePref: (key: keyof UserPrefs, value: boolean) => void;
  onClearHot: () => Promise<void>;
  onNavigate: (route: RouteId) => void;
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-[var(--ink)] cursor-pointer">
          {title}
        </label>
        <p className="type-meta mt-0.5">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--line-strong)]'
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function UtilityViews({
  route,
  prefs,
  accountLabel,
  cloudState,
  onOpenAuth,
  onTogglePref,
  onClearHot,
  onNavigate,
}: UtilityViewsProps) {
  if (route === 'settings') {
    return (
      <div className="animate-page-in space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="type-page-title">ปรับพื้นที่ให้เหมาะกับคุณ</h1>
            <p className="type-muted mt-1">เลือกการตอบสนองที่รู้สึกสบายตาและสบายใจ</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('choose')}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับหน้าหลัก
          </button>
        </div>

        {/* Display & sensory preferences */}
        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-2 sm:px-6 shadow-[var(--shadow-card)] divide-y divide-[var(--line)]">
          <ToggleRow
            id="pref-dark-mode"
            title="โหมดมืด"
            description="ลดความสว่างของหน้าจอ เหมาะสำหรับใช้งานตอนกลางคืนหรือเมื่อรู้สึกแสบตา"
            checked={prefs.darkMode}
            onChange={(next) => onTogglePref('darkMode', next)}
          />
          <ToggleRow
            id="pref-large-text"
            title="ตัวอักษรใหญ่ขึ้น"
            description="ขยายขนาดตัวหนังสือทั้งเว็บไซต์เพื่อให้อ่านสบายตาขึ้น"
            checked={prefs.largeText}
            onChange={(next) => onTogglePref('largeText', next)}
          />
          <ToggleRow
            id="pref-reduce-motion"
            title="ลดการเคลื่อนไหว"
            description="ปิดอนิเมชันและลูกเล่นขยับตัวทั้งหมด เหมาะสำหรับผู้ที่ไวต่อแสงหรือการเคลื่อนไหว"
            checked={prefs.reduceMotion}
            onChange={(next) => onTogglePref('reduceMotion', next)}
          />
          <ToggleRow
            id="pref-ambient"
            title="บรรยากาศเคลื่อนไหวเบาๆ"
            description="เปิดแสงพื้นหลังลอยช้าๆ (ปิดไว้เป็นค่าเริ่มต้นเพื่อให้หน้าจอสงบที่สุด)"
            checked={prefs.ambientEffects}
            onChange={(next) => onTogglePref('ambientEffects', next)}
          />
          <ToggleRow
            id="pref-sound"
            title="เสียงประกอบเบาๆ"
            description="เสียงป็อปเบาๆ ตอนกดฟองสบู่ และเสียงเตือนนุ่มๆ เมื่อครบเวลาพัก"
            checked={prefs.soundEnabled}
            onChange={(next) => onTogglePref('soundEnabled', next)}
          />
        </section>

        {/* Quiet, unobtrusive optional account & data explanation section */}
        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-lg">
              <h2 className="type-card-title flex items-start gap-2">
                <Cloud className="mt-1 h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                <span>บัญชีสำหรับเก็บข้อมูลข้ามเครื่อง (ไม่บังคับ)</span>
              </h2>
              <p className="type-meta mt-1.5">
                {accountLabel
                  ? `เข้าสู่ระบบในชื่อ ${accountLabel} · ${
                      cloudState === 'locked'
                        ? 'กรอกรหัสผ่านเพื่อปลดล็อกข้อมูล'
                        : cloudState === 'syncing'
                          ? 'กำลังเข้ารหัสและซิงค์...'
                          : 'ข้อมูลโหมดใจค่อยค่อยถูกเข้ารหัสก่อนส่งเก็บ'
                    }`
                  : 'ไม่จำเป็นต้องสมัครสมาชิกก็ใช้งานได้ครบทุกเครื่องมือ แต่ถ้าอยากเก็บข้อมูลโหมดใจค่อยค่อยไว้เปิดดูจากเครื่องอื่น สามารถเข้าสู่ระบบได้ที่นี่'}
              </p>
            </div>
            <button
              type="button"
              id="settings-account-btn"
              onClick={onOpenAuth}
              className="min-h-[2.625rem] shrink-0 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] cursor-pointer whitespace-nowrap"
            >
              {accountLabel
                ? cloudState === 'locked'
                  ? 'ปลดล็อกบัญชี'
                  : 'จัดการบัญชี'
                : 'เข้าสู่ระบบ / สมัคร'}
            </button>
          </div>

          <div className="border-t border-[var(--line)] pt-4 space-y-2.5">
            <p className="text-xs font-medium text-[var(--ink)]">ข้อมูลของคุณถูกบันทึกอย่างไร</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
                <p className="text-xs font-medium text-[var(--ink)]">โหมดใจร้อนร้อน</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  อยู่ในหน่วยความจำชั่วคราวของแท็บนี้เท่านั้น ไม่บันทึกลงเครื่องและไม่ส่งขึ้นบัญชีแม้จะล็อกอินอยู่ ยกเว้นก้าวถัดไปที่คุณเลือกส่งเข้าโหมดใจค่อยค่อยเอง
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
                <p className="text-xs font-medium text-[var(--ink)]">โหมดใจค่อยค่อย · แบบไม่ล็อกอิน</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  เลือกได้ว่าจะไม่บันทึกเลย (หายเมื่อรีเฟรช), เก็บในเครื่องแบบสะดวก, หรือเข้ารหัสด้วยรหัสผ่านในเครื่อง
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--canvas)] p-3.5 sm:col-span-2">
                <p className="text-xs font-medium text-[var(--ink)]">โหมดใจค่อยค่อย · เมื่อล็อกอินบัญชี</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  ข้อมูลจะถูกเข้ารหัสด้วยรหัสผ่านของคุณในเบราว์เซอร์ก่อนส่งไปเก็บบนฐานข้อมูลหลักโดยไม่เขียนข้อความจริงทิ้งไว้ในเครื่อง หมายเหตุ: หากลืมรหัสผ่านจะไม่สามารถเปิดอ่านข้อมูลเดิมได้
                </p>
              </div>
            </div>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => onNavigate('slow-data')}
                className="text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
              >
                จัดการวิธีเก็บข้อมูลในเครื่อง (ดูแลข้อมูล) →
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="type-card-title">ล้างพื้นที่ใจร้อนร้อน</h2>
            <p className="type-meta mt-0.5">ลบข้อความชั่วคราว ร่างข้อความ และรีเซ็ตฟองสบู่ทั้งหมด</p>
          </div>
          <button
            type="button"
            onClick={onClearHot}
            className="inline-flex min-h-[2.625rem] items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            ล้างตอนนี้
          </button>
        </section>
      </div>
    );
  }

  if (route === 'help') {
    return (
      <div className="animate-page-in space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="type-page-title">คุณไม่จำเป็นต้องอยู่กับเรื่องนี้คนเดียว</h1>
            <p className="type-muted mt-1">
              หากพื้นที่นี้ยังไม่พอ การพูดคุยกับผู้เชี่ยวชาญหรือคนที่ไว้ใจเป็นอีกทางเลือกหนึ่งเสมอ
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('choose')}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับหน้าหลัก
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <section className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
            <div>
              <p className="type-meta">พูดคุยเรื่องสุขภาพจิต · ฟรี 24 ชั่วโมง</p>
              <h2 className="mt-2 text-xl font-semibold text-[var(--ink)]">สายด่วนสุขภาพจิต 1323</h2>
              <p className="type-muted mt-2">
                โทรฟรี ไม่คิดค่าบริการ และรับสายตลอด 24 ชั่วโมง สำหรับขอคำปรึกษาหรือระบายความรู้สึกกับนักจิตวิทยาในประเทศไทย
              </p>
            </div>
            <a
              href="tel:1323"
              className="mt-6 inline-flex min-h-[2.875rem] w-fit items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              โทร 1323
            </a>
          </section>

          <section className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
            <div>
              <p className="type-meta">เหตุฉุกเฉินทางการแพทย์ · 24 ชั่วโมง</p>
              <h2 className="mt-2 text-xl font-semibold text-[var(--ink)]">การแพทย์ฉุกเฉิน 1669</h2>
              <p className="type-muted mt-2">
                สำหรับเหตุฉุกเฉินทางการแพทย์ รวมถึงกรณีที่มีความเสี่ยงจะทำร้ายตัวเองหรือผู้อื่น หรืออยู่ในสถานการณ์ที่ไม่ปลอดภัยเร่งด่วนในประเทศไทย
              </p>
            </div>
            <a
              href="tel:1669"
              className="mt-6 inline-flex min-h-[2.875rem] w-fit items-center gap-2 rounded-xl bg-[var(--danger)] px-6 text-sm font-medium text-[var(--danger-fg)] hover:opacity-90"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              โทร 1669
            </a>
          </section>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <h2 className="type-card-title">ข้อควรจำเล็กๆ</h2>
          <p className="type-muted mt-2">
            หากคุณกำลังรู้สึกไม่ปลอดภัยหรืออยากพักคุยกับใครสักคน ลองติดต่อครอบครัว เพื่อนสนิท คุณครู หรือผู้เชี่ยวชาญใกล้ตัวได้ทันที เว็บไซต์นี้มีไว้ช่วยจัดจังหวะใจเบื้องต้นเท่านั้น ไม่สามารถทดแทนการดูแลจากผู้เชี่ยวชาญได้
          </p>
        </section>
      </div>
    );
  }

  // about
  return (
    <div className="animate-page-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title">เกี่ยวกับใจเย็นเย็น</h1>
          <p className="type-muted mt-1">พื้นที่เล็กๆ สำหรับพักใจและดูแลตัวเองในชีวิตประจำวัน</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('choose')}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          กลับหน้าหลัก
        </button>
      </div>

      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
        <div>
          <h2 className="type-card-title">กลับมาดูแลตัวเองจากสิ่งเล็กๆ</h2>
          <p className="type-muted mt-2">
            ใจเย็นเย็นเป็นเครื่องมือออนไลน์สำหรับช่วยพักจากอารมณ์ที่เข้มข้น ทบทวนความคิดอย่างเป็นธรรม และวางก้าวเล็กๆ ของวันอย่างยืดหยุ่น ไม่ใช่เครื่องมือวินิจฉัย การรักษา หรือบริการทางการแพทย์
          </p>
        </div>

        <div className="border-t border-[var(--line)] pt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">โหมดใจร้อนร้อน</h3>
            <p className="type-meta mt-1.5">
              ข้อความทั้งหมดอยู่ในหน่วยความจำของแท็บนี้เท่านั้น ไม่ถูกบันทึกลงเครื่องและไม่ส่งขึ้นบัญชี เมื่อรีเฟรชหรือปิดหน้าต่างข้อความจะหายไปทันที ยกเว้นก้าวถัดไปที่คุณเลือกส่งเข้าโหมดใจค่อยค่อยเอง
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">โหมดใจค่อยค่อย</h3>
            <p className="type-meta mt-1.5">
              ใช้งานได้ทันทีแบบไม่สมัคร โดยเลือกเก็บเฉพาะรอบนี้ เก็บในเครื่องแบบไม่ล็อก หรือเข้ารหัสด้วยรหัสผ่านในเครื่องก็ได้ และถ้าอยากซิงค์ข้ามเครื่องสามารถเข้าสู่ระบบบัญชีฐานข้อมูลหลัก (แบบเข้ารหัสก่อนส่ง) ได้จากหน้าตั้งค่าหรือหน้าดูแลข้อมูล
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-4">
        <div>
          <h2 className="type-card-title">ได้รับแรงบันดาลใจจากหลัก CBT</h2>
          <p className="type-muted mt-2">
            เครื่องมือหลายส่วนในใจเย็นเย็นได้รับแรงบันดาลใจจากหลัก{' '}
            <strong className="font-medium text-[var(--ink)]">
              CBT (Cognitive Behavioral Therapy)
            </strong>{' '}
            หรือการปรับความคิดและพฤติกรรม ซึ่งเป็นแนวทางทางจิตวิทยาที่ชวนสังเกตความเชื่อมโยงระหว่าง{' '}
            <strong className="font-medium text-[var(--ink)]">
              เหตุการณ์ → ความคิด → อารมณ์ → การกระทำ
            </strong>{' '}
            เพื่อให้เห็นความคิดอัตโนมัติชัดขึ้น ชั่งข้อมูลรอบด้าน และเลือกมุมมองหรือก้าวเล็กๆ ที่เป็นธรรมกับตัวเองมากขึ้น
          </p>
        </div>

        <div className="border-t border-[var(--line)] pt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">ส่วนที่นำแนวคิดมาใช้</h3>
            <p className="type-meta mt-1.5">
              หน้าเข้าใจตัวเอง (การแยกเหตุการณ์ ความคิดแรก คะแนนความเชื่อ กับดักความคิด และมุมมองที่สมดุล) การเช็กระดับอารมณ์ 0–10 และการแบ่งก้าวเล็กๆ ในโหมดใจค่อยค่อย รวมถึงเทคนิคผ่อนจังหวะอย่างการหายใจและ 5-4-3-2-1 เมื่ออารมณ์ยังเข้มข้น
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">ขอบเขตของเว็บไซต์</h3>
            <p className="type-meta mt-1.5">
              ใจเย็นเย็นนำหลักการบางส่วนมาปรับเป็นเครื่องมือดูแลใจเบื้องต้นด้วยตัวเองเท่านั้น ไม่ใช่โปรแกรมการบำบัดด้วย CBT เต็มรูปแบบ ไม่ใช่การวินิจฉัยโรค และไม่สามารถทดแทนการพูดคุยกับนักจิตวิทยาหรือแพทย์ผู้เชี่ยวชาญได้
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-3">
        <h2 className="type-card-title">ประกาศความเป็นส่วนตัว (Privacy)</h2>
        <ul className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
          <li>• <strong className="font-medium text-[var(--ink)]">ข้อมูลที่เก็บ:</strong> หากไม่สมัครสมาชิก ระบบจะไม่เก็บข้อมูลส่วนบุคคลใดๆ บนเซิร์ฟเวอร์ หากเลือกสร้างบัญชีหรือเข้าสู่ระบบด้วย Google จะเก็บเฉพาะอีเมล ชื่อที่แสดง (ถ้ามี) และข้อมูลโหมดใจค่อยค่อยที่เข้ารหัสด้วยรหัสผ่านของคุณเองแล้ว</li>
          <li>• <strong className="font-medium text-[var(--ink)]">วัตถุประสงค์:</strong> ใช้เพื่อยืนยันตัวตนและซิงค์ข้อมูลโหมดใจค่อยค่อยข้ามอุปกรณ์ของคุณเท่านั้น ไม่มีการขายข้อมูล ไม่มีการยิงโฆษณา และไม่มีตัวติดตามพฤติกรรม</li>
          <li>• <strong className="font-medium text-[var(--ink)]">ฟอนต์และทรัพยากร:</strong> แบบอักษร Prompt ถูกฝังมาพร้อมกับเว็บไซต์โดยตรง ไม่มีการเรียกโหลดฟอนต์จากภายนอก</li>
          <li>• <strong className="font-medium text-[var(--ink)]">ระยะเวลาเก็บข้อมูล:</strong> ข้อมูลในเครื่องจะอยู่จนกว่าคุณจะล้างข้อมูลเอง ส่วนข้อมูลบัญชีบนฐานข้อมูลหลักจะถูกเก็บไว้ตราบเท่าที่บัญชียังเปิดใช้งานอยู่ และลบออกทันทีเมื่อคุณกดลบบัญชีถาวร</li>
          <li>• <strong className="font-medium text-[var(--ink)]">สิทธิของผู้ใช้งาน:</strong> คุณสามารถล้างข้อมูลในเครื่อง ล้างข้อมูลเก่าในบัญชี หรือลบบัญชีพร้อมข้อมูลทั้งหมดบนฐานข้อมูลหลักได้ด้วยตนเองทุกเมื่อในหน้าต่างจัดการบัญชี</li>
          <li>• <strong className="font-medium text-[var(--ink)]">ช่องทางติดต่อผู้ดูแล:</strong> โทร <a href="tel:0635763226" className="underline underline-offset-2 text-[var(--ink)] hover:text-[var(--accent)]">063 576 3226</a> · Facebook: <a href="https://www.facebook.com/share/14zjm9qcEMM/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-medium text-[var(--ink)] hover:text-[var(--accent)]">Tanatat Jindaon</a></li>
        </ul>
      </section>
    </div>
  );
}

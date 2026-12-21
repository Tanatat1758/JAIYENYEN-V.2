import { ArrowRight } from 'lucide-react';
import { CloudMascot, FlameMascot } from '../components/Mascots';
import type { RouteId } from '../types';

interface ChooseViewProps {
  onNavigate: (route: RouteId) => void;
}

export function ChooseView({ onNavigate }: ChooseViewProps) {
  return (
    <section className="animate-page-in flex flex-col items-center">
      <div className="max-w-xl text-center">
        <p className="type-meta mb-3">พื้นที่เล็กๆ ให้ใจได้พัก</p>
        <h1 className="type-display">
          ตอนนี้ใจของคุณ
          <br />
          อยากอยู่ในพื้นที่แบบไหน
        </h1>
        <p className="type-muted mt-4">
          เลือกได้ตามความรู้สึก เปลี่ยนโหมดเมื่อไรก็ได้
          <br className="hidden sm:inline" /> ไม่ต้องรีบ และไม่ต้องพร้อมไปเสียทุกอย่าง
        </p>
      </div>

      <div className="mt-10 grid w-full grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
        {/* Hot mode card */}
        <a
          href="#hot-home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('hot-home');
          }}
          className="mode-card-hot group flex flex-col justify-between rounded-3xl border p-7 sm:p-8 text-left transition-all duration-200 hover:-translate-y-0.5"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <FlameMascot size="lg" />
              <span className="mode-card-sub text-xs font-medium">พักจากอารมณ์ที่เข้มข้น</span>
            </div>
            <h2 className="mt-6 text-[1.4rem] font-semibold leading-snug text-current">
              โหมดใจร้อนร้อน
            </h2>
            <p className="mode-card-desc mt-2.5 text-[0.92rem] leading-relaxed">
              วางความรู้สึก ระบายสิ่งที่ค้างอยู่ พักหายใจสั้นๆ แล้วค่อยๆ ให้ใจได้ผ่อนจังหวะลง
            </p>
          </div>

          <div className="mode-card-cta mt-7 inline-flex items-center gap-2 text-sm font-medium">
            <span>เข้าพื้นที่ใจร้อนร้อน</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </a>

        {/* Slow mode card */}
        <a
          href="#slow-overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('slow-overview');
          }}
          className="mode-card-slow group flex flex-col justify-between rounded-3xl border p-7 sm:p-8 text-left transition-all duration-200 hover:-translate-y-0.5"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <CloudMascot size="lg" />
              <span className="mode-card-sub text-xs font-medium">ค่อยๆ ดูแลวันของคุณ</span>
            </div>
            <h2 className="mt-6 text-[1.4rem] font-semibold leading-snug text-current">
              โหมดใจค่อยค่อย
            </h2>
            <p className="mode-card-desc mt-2.5 text-[0.92rem] leading-relaxed">
              เช็กพลังของวันนี้ วางก้าวเล็กๆ เขียนบันทึกถึงตัวเอง และใช้ชีวิตในจังหวะที่พอไหว
            </p>
          </div>

          <div className="mode-card-cta mt-7 inline-flex items-center gap-2 text-sm font-medium">
            <span>เข้าพื้นที่ใจค่อยค่อย</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </a>
      </div>

      <p className="mt-8 text-center text-xs text-[var(--ink-subtle)]">
        ใช้งานได้ทันที ไม่ต้องสมัครสมาชิก · โหมดใจร้อนร้อนไม่บันทึกข้อมูล ยกเว้นก้าวถัดไปที่คุณเลือกส่งเข้าโหมดใจค่อยค่อยเอง
      </p>
    </section>
  );
}

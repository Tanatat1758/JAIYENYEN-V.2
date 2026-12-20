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
        <button
          type="button"
          onClick={() => onNavigate('hot-home')}
          className="group flex flex-col justify-between rounded-3xl border border-[#e7d4c6] bg-[#fdf5ee] p-7 sm:p-8 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#d9bba5] hover:shadow-[0_12px_30px_rgba(122,61,24,0.08)] cursor-pointer"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <FlameMascot size="lg" />
              <span className="text-xs text-[#8f5737]">พักจากอารมณ์ที่เข้มข้น</span>
            </div>
            <h2 className="mt-6 text-[1.4rem] font-semibold leading-snug text-[#46291a]">
              โหมดใจร้อนร้อน
            </h2>
            <p className="mt-2.5 text-[0.92rem] leading-relaxed text-[#715241]">
              วางความรู้สึก ระบายสิ่งที่ค้างอยู่ พักหายใจสั้นๆ แล้วค่อยๆ ให้ใจได้ผ่อนจังหวะลง
            </p>
            <p className="mt-3 text-xs text-[#8c6a56]">
              ไม่บันทึกลงเครื่อง · รีเฟรชเมื่อไรข้อความหายทันที
            </p>
          </div>

          <div className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#9f4620]">
            <span>เข้าพื้นที่ใจร้อนร้อน</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </button>

        {/* Slow mode card */}
        <button
          type="button"
          onClick={() => onNavigate('slow-overview')}
          className="group flex flex-col justify-between rounded-3xl border border-[#cfe0f0] bg-[#f0f7fd] p-7 sm:p-8 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b5d0ea] hover:shadow-[0_12px_30px_rgba(30,78,128,0.08)] cursor-pointer"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <CloudMascot size="lg" />
              <span className="text-xs text-[#3b6a96]">ค่อยๆ ดูแลวันของคุณ</span>
            </div>
            <h2 className="mt-6 text-[1.4rem] font-semibold leading-snug text-[#1e3750]">
              โหมดใจค่อยค่อย
            </h2>
            <p className="mt-2.5 text-[0.92rem] leading-relaxed text-[#4b6782]">
              เช็กพลังของวันนี้ วางก้าวเล็กๆ เขียนบันทึกถึงตัวเอง และใช้ชีวิตในจังหวะที่พอไหว
            </p>
            <p className="mt-3 text-xs text-[#617c96]">
              เลือกได้ว่าจะไม่บันทึก หรือเข้ารหัสเก็บไว้ในเครื่อง
            </p>
          </div>

          <div className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#24609a]">
            <span>เข้าพื้นที่ใจค่อยค่อย</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </button>
      </div>

      <p className="mt-8 text-center text-xs text-[var(--ink-subtle)]">
        ใช้งานได้ทันที ไม่ต้องสมัครสมาชิก และไม่ต้องกรอกอีเมล
      </p>
    </section>
  );
}

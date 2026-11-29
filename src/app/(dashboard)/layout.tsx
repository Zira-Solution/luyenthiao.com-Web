import { BottomNav, Topbar } from '@/components/common'
import { DreamySkyBackground } from '@/components/dashboard'
import { getPlanets } from '@/lib/api/public'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const planetsRes = await getPlanets()
  const planets = planetsRes.ok ? planetsRes.data : toPlanets(fixturePlanets)

  return (
    <div className="relative isolate h-[100dvh] w-full overflow-hidden font-sans">
      {/* Living Dream Worlds Sky Atmosphere */}
      <DreamySkyBackground />

      {/* Top Header */}
      <Topbar />

      <div className="short-landscape-layout-padding relative z-10 flex h-full flex-col pt-[58px] pb-[calc(76px+env(safe-area-inset-bottom,0px))] sm:pt-[74px] sm:pb-[84px] md:pt-[90px] md:pb-[98px]">
        {/* Main Content (Swiper Planets or Pages) */}
        <main className="scrollbar-game flex w-full flex-1 flex-col items-center overflow-x-hidden overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Bottom Navigation */}
      <div className="absolute bottom-0 z-50 w-full">
        <BottomNav planets={planets} />
      </div>
    </div>
  )
}

import LandingNav from '../../components/landing/LandingNav.jsx';
import HeroSection from '../../components/landing/HeroSection.jsx';
import AlurSection from '../../components/landing/AlurSection.jsx';
import PeranSection from '../../components/landing/PeranSection.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';

/*
  Landing page SIKARYA (alamat "/").
  Setiap bagian ada di src/components/landing/, isinya di src/data/landing.js,
  dan ilustrasinya di src/assets/landing/.
*/
export default function LandingPage() {
  return (
    <div className="landing overflow-x-clip bg-surface text-ink">
      <LandingNav />
      <main>
        <HeroSection />
        <AlurSection />
        <PeranSection />
      </main>
      <LandingFooter />
    </div>
  );
}

const INDUSTRY_PARTNERS: ReadonlyArray<{
  name: string;
  logo: string;
  rounded?: boolean;
}> = [
  {
    name: "THE PIE",
    logo: "https://static.aeccglobal.com/PIE_main_logo_2_c485ee9975.png",
  },
  {
    name: "THE World University Rankings",
    logo: "https://static.aeccglobal.com/the_world_rankings_1024x683_1_removebg_preview_1_f5b45ae51f.png",
  },
  {
    name: "MIA — Migration Institute of Australia",
    logo: "https://static.aeccglobal.com/horizontal_logo_1_removebg_preview_1_1e200461bc.png",
  },
  {
    name: "ECAN",
    logo: "https://static.aeccglobal.com/1586149945_1_removebg_preview_1_82a1323d46.png",
  },
  {
    name: "IEAA — International Education Association of Australia",
    logo: "https://static.aeccglobal.com/IEAA_Inline_LOGO_RGB_1_removebg_preview_1_1_3fc42f59b3.png",
  },
  {
    name: "ICEF",
    logo: "https://static.aeccglobal.com/0012000000ewr_M9_AAI_badge_c805247418.png",
  },
  {
    name: "AIRC — American International Recruitment Council",
    logo: "https://static.aeccglobal.com/AIRC_certificate_71500e4358.png",
  },
  {
    name: "Border Pass",
    logo: "/partners/border-pass.jpg",
    rounded: true,
  },
  {
    name: "Partner",
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUQuL6xm4ZDyaDUXT9LR3SBmiyMAH1gmMe6aonOUOZJQ&s=10",
  },
];

export function IndustryPartnershipsSection() {
  const track = [...INDUSTRY_PARTNERS, ...INDUSTRY_PARTNERS];

  return (
    <section className="w-full overflow-hidden border-t border-border bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-bold tracking-tight text-foreground sm:mb-10 sm:text-3xl">
          Our Industry Partnerships
        </h2>
        <div className="marquee-wrapper relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent sm:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent sm:w-20"
          />
          <div className="animate-marquee items-center">
            {track.map((partner, idx) => (
              <div
                key={`${partner.name}-${idx}`}
                aria-hidden={idx >= INDUSTRY_PARTNERS.length}
                className="flex h-16 w-36 shrink-0 items-center justify-center px-4 transition-transform duration-200 hover:scale-105 sm:h-20 sm:w-44 sm:px-6"
              >
                <img
                  src={partner.logo}
                  alt={idx < INDUSTRY_PARTNERS.length ? partner.name : ""}
                  loading="lazy"
                  className={`max-h-14 w-auto max-w-full object-contain sm:max-h-16${
                    partner.rounded ? " rounded-lg shadow-xs" : ""
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* Hartline — fictional campaign data (independent portfolio version).
   Every title/client/art below is invented for this study. No original LxL
   campaign artwork, titles or branding are used. */
window.HARTLINE_DATA = (() => {
  const FILTERS = ["All","Key Art","Social Campaigns","Unit","EPK","Editorial","Activations","International"];
  // hue pairs give each fictional campaign its own colour world (pure CSS/SVG art)
  const P = (slug,title,client,services,location,h1,h2,aspect,kind,desc) => ({slug,title,client,services,location,hue:[h1,h2],aspect,kind,desc});
  const PROJECTS = [
    P("velvet-heist","Velvet Heist","Streamline+",["Key Art","Unit","EPK","Social Campaigns"],"UK",350,18,"wide","poster","A jewel-thief caper shot across Mayfair's auction houses — moody gold key art and a night-shoot unit campaign."),
    P("meridian","Meridian: Northbound","Atlas TV",["Key Art","International","Editorial"],"Iceland & UK",210,260,"portrait","series","A polar thriller: ice-blue key art, glacier unit stills and an editorial portrait series."),
    P("salt-and-smoke","Salt & Smoke","BBC-style broadcaster (fictional)",["Unit","EPK","Social Campaigns"],"Cornwall, UK",28,45,"wide","still","Cornish fishing drama. Salt-spray unit photography and a director-led EPK film."),
    P("the-cartographer","The Cartographer","Meridian Films",["Key Art","Editorial","International"],"Morocco",160,30,"portrait","poster","A mapmaker's odyssey — sand, ink and parchment textures for poster and press."),
    P("neon-parish","Neon Parish","Channel Nine (fictional)",["Social Campaigns","Activations"],"Manchester, UK",290,190,"wide","social","Community drama with a giant mural activation and a meme-native social rollout."),
    P("kingfisher","Kingfisher","Hartline Originals",["Key Art","Unit"],"Norfolk, UK",190,120,"portrait","poster","Slow-cinema river tale; teal-and-amber key art shot on the Broads."),
    P("half-light","Half Light","Nocturne Pictures",["EPK","Unit","Editorial"],"Scotland",240,275,"wide","still","A lighthouse keeper mystery — blue-hour unit stills and press portraits."),
    P("the-last-reel","The Last Reel","Archive+ (fictional)",["Key Art","Activations","International"],"France & UK",45,15,"portrait","poster","Meta-cinema about a vanishing film lab; grain-drenched poster and a pop-up projection tour."),
    P("feral","Feral","Wildseed TV",["Social Campaigns","Unit"],"Wales",95,140,"wide","social","Rewilding reality series; vertical-first social assets and muddy, joyful unit film."),
    P("grandmothers-club","The Grandmothers' Club","Comet Comedy (fictional)",["Key Art","Social Campaigns","Editorial"],"UK",330,20,"portrait","poster","Sitcom about a heist-running bridge club — warm burgundy-pink key art."),
    P("deep-field","Deep Field","Orbital Media (fictional)",["Key Art","EPK","International"],"Namibia & UK",220,250,"wide","poster","Astronomer biopic under desert skies; star-field key art and an observatory EPK."),
    P("courtroom-9","Courtroom No. 9","Legal+eagle (fictional)",["Unit","Editorial"],"London, UK",0,35,"wide","still","Chamber drama shot in a real Old Bailey courtroom — stark unit stills."),
    P("paper-moons","Paper Moons","Lantern Animation (fictional)",["Key Art","Activations"],"UK & Japan",280,320,"portrait","poster","Stop-motion romance; handcrafted paper-texture poster and a travelling exhibition."),
    P("the-understudy","The Understudy","StageDoor Films (fictional)",["EPK","Unit","Social Campaigns"],"London, UK",15,50,"wide","still","Backstage thriller in a West End theatre — velvet-reds and ghost-light unit stills."),
    P("harbour-lights","Harbour Lights","Ferry TV (fictional)",["Social Campaigns","Editorial","Activations"],"Bristol, UK",200,170,"wide","social","Port-city soap with a dockside light-show activation."),
    P("winter-solstice","Winter Solstice","Nordhaus (fictional)",["Key Art","International","Unit"],"Sweden",230,180,"portrait","poster","Arctic folk horror; bone-white key art and snow-blind unit campaign."),
    P("second-service","Second Service","Café Noir Pictures (fictional)",["Unit","EPK"],"Paris & London",355,25,"wide","still","A chef's-second-chance romance — steam, marble and midnight unit stills."),
    P("the-ferryman","The Ferryman","Riverline (fictional)",["Key Art","Editorial"],"Ireland",150,95,"portrait","poster","Mythic river-crossing drama; mist-green key art."),
    P("afterglow","Afterglow","Solstice Records TV (fictional)",["Social Campaigns","Activations","EPK"],"Berlin & London",315,265,"wide","social","Rave-culture drama; strobe-lit social assets and a warehouse launch night."),
    P("house-of-tides","House of Tides","Dynasty+ (fictional)",["Key Art","Unit","Editorial","International"],"Cornwall & Spain",205,160,"portrait","poster","Saga of a crumbling seaside dynasty — salt-weathered portraits."),
    P("the-summiteers","The Summiteers, DE","Alpen Format (fictional)",["EPK","Social Campaigns","International"],"Austria",195,225,"wide","social","Alpine rescue-format; vertigo unit film and vertical social cuts.")
  ];
  const SERVICES = [
    {slug:"key-art",name:"Key Art",hue:[18,350],blurb:"We create bold, innovative key visuals that make an impact from the first concept to the final deliverable.",desc:"Poster and hero key art developed with directors, designers and photographers — one image that carries the whole campaign."},
    {slug:"social-campaigns",name:"Social Campaigns",hue:[290,190],blurb:"We've produced global social campaigns for some of the biggest streamers and broadcasters in the world.",desc:"Platform-native asset suites: vertical cuts, reactive formats and launch-day toolkits built to travel."},
    {slug:"unit",name:"Unit",hue:[210,260],blurb:"We're involved from day one, at read-throughs and across the whole production.",desc:"Unit stills photographers embedded on set, capturing the frames publicity actually needs — heroes, candids and detail."},
    {slug:"shoot-production",name:"Shoot Production",hue:[45,20],blurb:"Seamless, cost-efficient and high-quality production, moving fast when it matters.",desc:"Full shoot production: casting, locations, crew and post — calm logistics, ambitious pictures."},
    {slug:"creative-direction",name:"Creative Direction",hue:[160,30],blurb:"We set the creative direction that holds everything together.",desc:"A single visual language across key art, social, EPK and editorial so every output feels like one campaign."},
    {slug:"epk",name:"EPK",hue:[240,275],blurb:"Every production has a story behind the narrative.",desc:"Electronic press kits: behind-the-scenes film, interviews and photography packaged for press and partners."},
    {slug:"editorial",name:"Editorial",hue:[330,20],blurb:"We find moments and turn them into editorial content that brings a production to life for press and fans.",desc:"Magazine-grade portrait and set editorial, art-directed to the title's world."},
    {slug:"activations",name:"Activations",hue:[15,50],blurb:"We don't just promote shows. We make people feel them.",desc:"Physical moments — pop-ups, installations and live events that put audiences inside the story."}
  ];
  const STUDIOS_SERVICES = [
    {name:"Live Stream",blurb:"From concept development through to live delivery, we produce and curate impactful live streaming experiences — no matter the scale."},
    {name:"BTS",blurb:"The story behind the scenes can be as important as the final result, so we capture these moments with the same creative care."},
    {name:"EPK Packages",blurb:"We work closely with artists, labels and publicists to create compelling music EPKs that elevate every release and adapt across platforms."},
    {name:"Campaign Development",blurb:"Bold, audience-focused campaigns combining creative strategy with production expertise."},
    {name:"Stills",blurb:"From hero campaign imagery to editorial portraits and social content, exceptional still photography tailored to every brief."},
    {name:"AV",blurb:"Where creative direction, storytelling and production expertise come together to deliver engaging audience experiences."}
  ];
  const STUDIOS_PROJECTS = [
    P("kitlaunch-26","KitLaunch '26","Northbank Sport (fictional)",["AV","Stills"],"Milan, IT",225,205,"wide","poster","An AV + stills campaign launching a fictional football club's new-season kit with a heritage sportswear brand."),
    P("beyond-the-game","Beyond The Game (Reimagined)","Retro Threads Co. (fictional)",["Stills","Editorial"],"London, UK",200,170,"portrait","series","Vintage kit pieces reimagined by independent designers — stills campaign & editorial lookbook."),
    P("golden-hour-fizz","Golden Hour Fizz","Maison Céleste (fictional)",["AV"],"United Kingdom",45,35,"wide","social","An AV Christmas campaign for a fictional sparkling-wine house."),
    P("distilled","Distilled In Tuscany","Juniper & Co. (fictional gin)",["Stills","AV"],"Tuscany, IT",160,120,"portrait","poster","Behind-the-scenes of small-batch gin production — stills & AV."),
    P("street-time","Street Time","Swiss-style watch lab (fictional)",["AV"],"Central London, UK",0,240,"wide","social","A street-shot AV campaign for a fictional watch collection."),
    P("kit-2526","Away Kit '25/26","Northbank Sport (fictional)",["Stills"],"Italy",225,250,"wide","still","Stills campaign for the fictional 25/26 away kit, shot on location in Italy."),
    P("rooftop-switch","Rooftop Switch","DJ duo (fictional)",["Live Stream","AV"],"Central London, UK",280,320,"wide","social","A live-set broadcast from a central London rooftop.")
  ];
  const TESTIMONIALS = [
    {quote:"Through every twist, turn and curve ball — and in our industry there are always a few — they always remain positive and professional.",name:"Katy N. (fictionalised)",role:"Agent"},
    {quote:"Everything flows, from pre-production to the time on set. They are organised, lovely, professional and proactive.",name:"Tomi D. (fictionalised)",role:"Creative Director"},
    {quote:"Working with Hartline in Paris, London or Brussels is always a pleasure. Attentive, kind, professional, and great to work with.",name:"Mathilde G. (fictionalised)",role:"Producer"},
    {quote:"As a photographer it's simple: I want to shoot each job to the very best of my ability. And Hartline lets me do just that.",name:"Michael W. (fictionalised)",role:"Photographer"}
  ];
  return {FILTERS, PROJECTS, SERVICES, STUDIOS_SERVICES, STUDIOS_PROJECTS, TESTIMONIALS,
    EMAIL:"hello@hartline-studio.example"};
})();

---
title: "Map Projections Explained: Why Every Flat World Map Distorts the Earth"
seoTitle: "Map Projections Explained: Why Flat World Maps Distort the Earth"
dek: "Flat maps of a round world are always a bargain with the truth. This guide explains what map projections do, which properties they can and cannot keep, and why the choice of projection matters."
description: "Map projections explained: how Mercator, Gall–Peters, Robinson, Equal Earth and Mollweide work, what they preserve and why every flat world map distorts."
cluster: world-maps
published: "2026-12-25"
updated: "2026-12-27"
tldr: "A map projection is a mathematical method for showing the curved surface of the Earth on a flat map, and every projection must distort shape, area, distance or direction because a sphere cannot be flattened without stretching or tearing. Mercator preserves local shape and compass bearings but enlarges high-latitude areas enormously, making Greenland look as large as Africa when Africa is about fourteen times bigger. Equal-area projections such as Equal Earth and Mollweide keep area ratios true at the cost of distorted shapes, while compromise projections such as Robinson and Winkel Tripel balance the errors. The right projection depends on the job: Mercator for navigation, an equal-area projection for thematic world maps and a compromise or equal-area projection for classroom walls."
tags:
  - "Map projections"
  - "Mercator projection"
  - "Cartography"
  - "World maps"
  - "Equal Earth"
keywords:
  - "map projections explained"
  - "what is a map projection"
  - "Mercator projection"
  - "why does Greenland look as big as Africa"
  - "Gall Peters projection"
  - "Robinson projection"
  - "Equal Earth projection"
  - "conformal vs equal area"
  - "Tissot indicatrix"
  - "Web Mercator EPSG 3857"
keyFacts:
  - label: "Subject"
    value: "How map projections turn the round Earth into flat maps, and what each type preserves or distorts"
  - label: "Core problem"
    value: "A sphere cannot be flattened onto a plane without stretching or tearing; Gauss proved no flat map can keep all distances, areas and angles at once"
  - label: "Four properties"
    value: "Shape (conformal), area (equal-area), distance (equidistant) and direction (azimuthal) — no projection keeps all four"
  - label: "Mercator"
    value: "1569; conformal and useful for navigation; scale grows as sec(latitude) — 2× at 60° and nearly 6× at 80°"
  - label: "Greenland vs Africa"
    value: "Greenland is about 2.2 million km²; Africa is about 30.4 million km² — roughly 14 times larger, yet they look similar on Mercator"
  - label: "Web maps"
    value: "Google Maps, OpenStreetMap and most tile maps use Web Mercator (EPSG:3857), a variant of Mercator"
hero:
  src: "/blog/map-projections-explained/hero.jpg"
  width: 1600
  height: 900
  alt: "A side-by-side comparison of Greenland and Africa on the Mercator projection and on the equal-area Equal Earth projection, showing Greenland appearing similar in size to Africa on Mercator but far smaller on Equal Earth"
  caption: "Mercator (left) and Equal Earth (right), comparing Greenland and Africa. On the Mercator projection Greenland looks comparable in size to Africa; in reality Africa is about fourteen times larger. The equal-area Equal Earth projection restores the true area ratio, at the cost of distorted shapes near the poles."
  credit: "Dariusz Kowalczyk, CC BY-SA 4.0 · via Wikimedia Commons"
  source: "https://commons.wikimedia.org/wiki/File:Mercator_and_Equal_Earth_projections,_Africa_and_Greenland,_comparison.png"
og:
  src: "/blog/map-projections-explained-og.jpg"
  width: 1200
  height: 630
  alt: "Map Projections Explained — a comparison of Greenland and Africa on Mercator and Equal Earth projections, with the title of the guide overlaid"
featuredMapIds:
  - "erdkarte-in-mercators-projection-zugleich-als-karte-v-au-a97d62"
  - "chart-of-the-world-on-mercators-projection-c91997"
  - "chart-of-the-world-on-mercators-projection-82643d"
  - "orbis-terrarum-antiquus-in-scholarum-usum-descriptus-b78112"
relatedPosts:
  - "history-of-world-maps"
  - "mythical-places-on-old-world-maps"
  - "vintage-world-maps-buying-guide"
  - "gerardus-mercator"
  - "how-to-read-military-maps"
faq:
  - question: "What is a map projection in simple terms?"
    answer: "A map projection is a set of mathematical rules for representing the curved surface of the Earth on a flat sheet or screen. Because a sphere cannot be flattened without stretching or tearing, every projection has to give something up: it may keep areas correct but distort shapes, keep shapes and angles correct but distort areas, or compromise between the two. The projection is usually stated in the map’s legend or title, and it determines how the map should be read."
  - question: "Which map projection is the most accurate?"
    answer: "No single projection is most accurate for everything, because accuracy means different things. For comparing the true sizes of countries and continents, equal-area projections such as Equal Earth, Mollweide or Eckert IV are accurate. For keeping local shapes and compass bearings, conformal projections such as Mercator or Lambert conformal conic are accurate. For navigating by great-circle routes, azimuthal projections centred on the route are best. A good atlas will choose the projection that suits each map’s purpose."
  - question: "Why does Greenland look as big as Africa on a Mercator map?"
    answer: "On the Mercator projection the scale increases with distance from the equator in every direction. Near 60 degrees north the linear scale is doubled and areas are about four times too large; near 80 degrees the linear scale is almost six times the equatorial scale and areas are exaggerated roughly 33 times. Greenland lies mostly between 60°N and 83°N, so it is enlarged enormously, while Africa straddles the equator. Greenland’s real area is about 2.2 million square kilometres and Africa’s about 30.4 million — a ratio of about 14 to 1."
  - question: "Is the Gall–Peters projection better than Mercator?"
    answer: "It depends on the purpose. The Gall–Peters projection is equal-area, so it shows continents and countries in their true relative sizes, which makes it a defensible choice for thematic world maps about population, food or climate. But it distorts shapes badly: regions near the equator are stretched vertically and appear too tall and thin, while high-latitude regions are flattened. Mercator is better for navigation and local shape but exaggerates high-latitude areas. Neither is universally “better” — both are specialised tools."
  - question: "What is the difference between a conformal and an equal-area projection?"
    answer: "A conformal projection preserves local angles and shapes at every point, so small areas look right and a compass bearing can be drawn accurately; its cost is that areas vary enormously across the map. An equal-area projection preserves the relative areas of all regions, so a square centimetre on the map represents the same real area everywhere; its cost is that shapes become distorted, especially near the edges of the map. No flat projection can be both conformal and equal-area everywhere."
  - question: "What map projection does Google Maps use?"
    answer: "Google Maps, OpenStreetMap and most web mapping services use Web Mercator (EPSG:3857), a variant of the Mercator projection. It applies spherical Mercator formulas to coordinates on the WGS 84 ellipsoid, a small mathematical shortcut that makes it easy to divide the world into square map tiles at successive zoom levels. At street and regional scales the distortion is negligible, but at world scale Web Mercator greatly enlarges high-latitude regions, just as Mercator always has."
timeline:
  - year: "1569"
    title: "Mercator’s projection"
    body: "Gerardus Mercator publishes his world map with parallels spaced so that rhumb lines are straight, creating the first conformal cylindrical projection used for navigation."
  - year: "1772"
    title: "Lambert’s conformal conic"
    body: "Johann Heinrich Lambert describes the conformal conic projection that still carries his name and is widely used for mid-latitude regions."
  - year: "1805"
    title: "Mollweide and Albers"
    body: "Karl Mollweide publishes his equal-area pseudocylindrical projection, and Heinrich C. Albers describes an equal-area conic projection; both remain in use today."
  - year: "1827"
    title: "Gauss’s Theorema Egregium"
    body: "Carl Friedrich Gauss proves that the curvature of a surface cannot be changed without distortion, the mathematical foundation of the impossibility of a perfect flat map."
  - year: "1855"
    title: "Gall’s cylindrical projection"
    body: "James Gall describes an equal-area cylindrical projection with standard parallels at 45° north and south — the projection later promoted by Arno Peters."
  - year: "1881"
    title: "Tissot’s indicatrix"
    body: "Nicolas Auguste Tissot introduces the distortion ellipse that bears his name, allowing the distortions of any projection to be measured and shown visually."
  - year: "1921"
    title: "Winkel Tripel"
    body: "Oswald Winkel presents the Winkel Tripel, a compromise projection that averages two other projections to balance shape and area distortion; it is later adopted by the National Geographic Society."
  - year: "1963"
    title: "Robinson’s compromise"
    body: "Arthur H. Robinson designs the Robinson projection for Rand McNally, aiming at a world map that looks right to the viewer rather than satisfying one mathematical property."
  - year: "1973"
    title: "The Peters controversy"
    body: "Arno Peters promotes the Gall–Peters equal-area cylindrical projection as a fairer world map, sparking a long and heated debate about the politics of projection."
  - year: "2005"
    title: "Web Mercator goes mainstream"
    body: "Google Maps launches using Web Mercator (EPSG:3857); OpenStreetMap and other web mapping services follow, putting Mercator geometry on billions of screens."
  - year: "2018"
    title: "Equal Earth"
    body: "Bojan Šavrič, Tom Patterson and Bernhard Jenny publish the Equal Earth projection, a new equal-area pseudocylindrical world projection designed for thematic maps."
books:
  - title: "Flattening the Earth: Two Thousand Years of Map Projections"
    author: "John P. Snyder"
    note: "The standard history and technical survey of map projections from antiquity to the late twentieth century."
  - title: "Map Projections: A Working Manual"
    author: "John P. Snyder (USGS Professional Paper 1395, 1987)"
    note: "The practical reference for formulas and properties of hundreds of map projections, widely used by cartographers and developers."
  - title: "The History of Cartography, Volume 6: Cartography in the Twentieth Century"
    author: "Mark Monmonier (ed.)"
    note: "Scholarly essays on twentieth-century projection debates, including Peters, Robinson and the rise of digital mapping."
  - title: "Drawing the Line: Tales of Maps and Cartocontroversy"
    author: "Mark Monmonier"
    note: "An accessible and entertaining examination of how map projections and other cartographic choices shape public understanding."
sources:
  - label: "Wikipedia: Map projection"
    href: "https://en.wikipedia.org/wiki/Map_projection"
    note: "Definitions, properties, classification and history of map projections, with links to individual projection families (CC BY-SA 4.0)."
  - label: "Wikipedia: Mercator projection"
    href: "https://en.wikipedia.org/wiki/Mercator_projection"
    note: "Mathematics, scale factors, distortion, history and Web Mercator (CC BY-SA 4.0)."
  - label: "Wikipedia: Gall–Peters projection"
    href: "https://en.wikipedia.org/wiki/Gall%E2%80%93Peters_projection"
    note: "The equal-area cylindrical projection described by James Gall in 1855 and promoted by Arno Peters in 1973, with its properties and criticisms (CC BY-SA 4.0)."
  - label: "Wikipedia: Equal Earth projection"
    href: "https://en.wikipedia.org/wiki/Equal_Earth_projection"
    note: "The equal-area pseudocylindrical projection published in 2018, with its formula and use in thematic world maps (CC BY-SA 4.0)."
  - label: "USGS: Map Projections — A Working Manual (John P. Snyder)"
    href: "https://pubs.usgs.gov/pp/1395/report.pdf"
    note: "The full text of the classic technical manual: formulas, distortion analysis and properties of the major projections."
  - label: "EPSG:3857 — WGS 84 / Pseudo-Mercator"
    href: "https://epsg.io/3857"
    note: "Definition and parameters of Web Mercator, the coordinate reference system behind most online map tiles."
---

Every time you look at a flat map of the whole world, you are looking at a compromise. The Earth is a sphere — or, more precisely, an oblate ellipsoid — and a sphere cannot be flattened onto paper or a screen without stretching, squashing or tearing it somewhere. Mapmakers have spent more than two thousand years working out the cleverest ways to make that compromise, and the methods they devised are called map projections.

Map projections matter more than most people realise. They decide whether Greenland looks as big as Africa, whether sailing ships can plot a straight-line compass course, how the shape of your country changes in an atlas and what the world map on your phone really shows. This guide explains the main families of projection, what each one preserves and distorts, and how to choose the right one. It is the technical companion to [The History of World Maps](/blog/history-of-world-maps/) and to the [biography of Gerardus Mercator](/blog/gerardus-mercator/), whose 1569 projection is still the most famous of them all.

## Why flat maps cannot tell the whole truth

Imagine peeling the skin from an orange and pressing it flat. It will not lie down without stretching or tearing. The same is true of the Earth. In 1827 the mathematician Carl Friedrich Gauss proved a result now known as the *Theorema Egregium*: the curvature of a surface is an intrinsic property that cannot be changed without distortion. A sphere and a flat plane have different curvatures, so a map from one to the other must distort something.

What can be distorted? Four properties matter most:

- **Shape, or local angles.** A projection that preserves angles at every point is called **conformal**. Small areas keep their true shape, and compass bearings can be plotted accurately.
- **Area.** A projection that keeps the relative sizes of regions true is called **equal-area** (or equivalent). A square centimetre anywhere on the map represents the same real area.
- **Distance.** A projection that keeps distances true along certain lines is called **equidistant**. Usually only distances from one or two standard points or lines are preserved.
- **Direction.** A projection that shows true directions from a central point is called **azimuthal**. All straight lines drawn from the centre of the map give the correct bearing from that point.

No flat projection can preserve all four. Mercator keeps shape and direction (angles) but distorts area badly. Equal-area maps keep area but distort shape, especially near the edges. Compromise projections, such as Robinson or Winkel Tripel, deliberately allow small errors in every property to avoid large errors in any one. The French cartographer Nicolas Auguste Tissot devised a way to visualise these trade-offs in 1881: the **Tissot indicatrix**, an ellipse drawn on the map whose shape and size show how a small circle on the globe has been stretched or squashed at that point.

## The cylindrical family

Cylindrical projections wrap the globe around an imaginary cylinder and unroll it. They are the easiest to draw and the easiest to make into rectangular grids, which is why most world maps on screens and walls are cylindrical.

- **Equirectangular (plate carrée).** The simplest projection of all: longitude and latitude drawn as evenly spaced straight lines. A sheet of coordinates rather than a portrait of the Earth, it is still widely used for storing and displaying global data because the maths is trivial. It stretches east–west distances toward the poles and is neither conformal nor equal-area.
- **Mercator (1569).** A conformal cylindrical projection in which the spacing of parallels increases toward the poles so that local shapes and compass bearings are preserved. Mercator’s own 1569 world map made rhumb lines straight; the projection became the standard for sea charts and, much later, for web tiles.
- **Central cylindrical.** A perspective projection onto a tangent cylinder; it is neither conformal nor equal-area and is rarely used outside demonstration.
- **Gall stereographic (1855) and Miller cylindrical (1942).** Compromise cylindrical projections with less extreme polar exaggeration than Mercator. Miller’s is often used as a more balanced alternative for world maps.
- **Lambert cylindrical equal-area (1772) and Gall–Peters (1855/1973).** Equal-area cylindrical projections: the whole world becomes a rectangle in which area ratios are everywhere correct, but shapes are stretched vertically near the equator and compressed near the poles. The Gall–Peters version uses standard parallels at 45° north and south.

## Pseudocylindrical and compromise projections

Most world maps you see in atlases use pseudocylindrical projections, where the poles are lines rather than the full width of the map and the meridians curve. This reduces the extreme stretching of the polar regions while keeping an easy, oval-ish shape.

- **Mollweide (1805).** An equal-area pseudocylindrical projection with an ellipse-shaped map, popular for global scientific and thematic data.
- **Eckert IV and Eckert VI (1906).** Two of Max Eckert’s family of pseudocylindrical projections; Eckert IV is equal-area and widely used in atlases and classroom materials.
- **Robinson (1963).** Arthur H. Robinson’s compromise projection, designed to look pleasing and natural rather than to be strictly equal-area or conformal. It was used by Rand McNally and the National Geographic Society for decades.
- **Winkel Tripel (1921).** A compromise projection that averages two projections; its gentle, rounded world has been a favourite of the National Geographic Society since 1998.
- **Equal Earth (2018).** A modern equal-area pseudocylindrical projection developed by Bojan Šavrič, Tom Patterson and Bernhard Jenny to provide an equal-area world map that looks as pleasant as the Robinson projection. It has been widely adopted for thematic maps.
- **Goode homolosine (1923).** An interrupted equal-area projection that splits the oceans to keep the continents in better shape, often called the “orange-peel” map.

## Conic, azimuthal and other families

Not every projection is cylindrical, and many regional maps use other shapes:

- **Conic projections** roll the globe onto a cone and are ideal for mid-latitude regions that stretch east–west, such as the United States, Europe or Russia. **Lambert conformal conic** (1772) is used for aeronautical and topographic charts; **Albers** (1805) is an equal-area conic much used for country maps.
- **Azimuthal projections** project the globe from a point onto a plane touching it at one place. They are used for polar regions and for maps centred on a single city or radio station. The **stereographic** is conformal, the **Lambert azimuthal equal-area** preserves area, the **orthographic** looks like a globe seen from space, and the **gnomonic** shows great circles as straight lines and is used for navigation.
- **Polyhedral and interrupted projections** cut the globe into pieces and unfold them. Buckminster Fuller’s **Dymaxion** (1943) unfolds the world into a net of triangles and squares; the **AuthaGraph** (1999) maps the globe inside a rectangle by unfolding a tetrahedron; the interrupted **Goode homolosine** keeps the oceans in pieces to preserve the shapes of continents.

## Mercator: the navigator’s projection

Mercator’s projection deserves a closer look because it is both the most useful and the most misleading world map ever devised.

On Mercator’s map, meridians are evenly spaced vertical lines and parallels are horizontal lines whose spacing grows toward the poles. The projection is conformal: shapes and angles are preserved locally, and every rhumb line — a course of constant compass bearing — is a straight line. That is exactly what a navigator needs: draw a straight line between two points, measure its angle with a compass rose, and steer that bearing. That is why the projection became universal for nautical charts and, later, for marine navigation software.

The price is distortion of area. The scale factor at latitude φ is the secant of φ: the map is enlarged by about 1.15 times at 30°, 1.41 at 45°, 2.0 at 60°, 3.86 at 75° and 5.76 at 80°. Because areas are exaggerated by the square of the linear scale, the map’s area distortion is about fourfold at 60° and roughly 33-fold at 80°.

| Latitude | Linear scale (vs equator) | Area exaggeration |
| --- | --- | --- |
| 0° | 1.0× | 1.0× |
| 30° | 1.15× | 1.33× |
| 45° | 1.41× | 2.0× |
| 60° | 2.0× | 4.0× |
| 75° | 3.86× | 14.9× |
| 80° | 5.76× | 33.2× |

This is the source of the famous “Greenland problem”. Greenland has an area of about 2.2 million square kilometres; Africa has about 30.4 million — roughly fourteen times larger. Yet on a Mercator world map Greenland appears comparable in size to Africa, and Antarctica becomes a continent of impossible extent. The poles themselves cannot be shown at all.

Web Mercator (EPSG:3857) applies spherical Mercator formulas to coordinates on the WGS 84 ellipsoid, a simplification that makes square map tiles at each zoom level possible. Google Maps, OpenStreetMap, Mapbox and most other online maps use it. At street level the distortion is negligible; at world scale it is the same Mercator exaggeration that has misled map readers for centuries.

## The Peters controversy

In 1973 the German filmmaker and historian Arno Peters launched a world map with a bold claim: that it was the first map to show the world “as it really is”, because it gave every country its true relative area. The projection was in fact an equal-area cylindrical projection described by the Scottish clergyman James Gall in 1855, with standard parallels at 45° north and south. It quickly became known as the Gall–Peters projection.

The Peters map sparked one of the fiercest debates in the history of cartography. Its defenders argued that Mercator’s exaggeration of the northern, mainly richer countries was a form of political distortion, and that an equal-area map was fairer to the global South. Its critics — including professional cartographers — pointed out that the Gall–Peters projection distorts shapes severely: Africa and South America become long, thin strips, while northern regions are flattened. They also objected to the claim that any projection could be uniquely “correct”.

The debate has had at least one lasting benefit: it made the public aware that every world map is a choice. Mercator, Gall–Peters, Robinson and Equal Earth are all honest attempts to solve an impossible problem, and each is suited to particular uses.

## Choosing a projection

Which projection should you use? It depends on the task:

| Purpose | Good choices | Avoid |
| --- | --- | --- |
| Marine navigation and charts | Mercator | equal-area world maps for plotting bearings |
| Comparing areas (population, climate, land use) | Equal Earth, Mollweide, Eckert IV | Mercator |
| Classroom and general wall maps | Robinson, Winkel Tripel, Equal Earth, Natural Earth | large Mercator wall maps of the whole world |
| Polar regions | Polar stereographic, Lambert azimuthal equal-area | Mercator |
| Mid-latitude countries and regions | Lambert conformal conic, Albers | world projections |
| Web maps and map tiles | Web Mercator (EPSG:3857) | measuring distances at world scale |
| Global scientific data storage | Equirectangular | presenting the data as a true-to-life world portrait |

The scale bar is another useful warning sign. On a conformal projection such as Mercator, a single scale bar is only valid at one stated latitude; on a world map, one scale bar cannot be correct everywhere. A well-designed atlas states the projection and scale for every map.

## How to recognise a projection on an old map

Old world maps often announce their projection in the title — “in Mercators Projection” — but you can also read the shape of the map itself:

- **Parallels and meridians both straight and at right angles** suggests a cylindrical projection, usually Mercator or equirectangular. If the spacing of parallels grows toward the top and bottom, it is Mercator.
- **Straight parallels and curved meridians** suggests a pseudocylindrical projection such as Mollweide, Robinson or Eckert.
- **Curved parallels and straight meridians converging toward a pole** suggests a conic projection.
- **A circle around a central pole** suggests an azimuthal projection.
- **A world map with the Americas at the centre, or a non-Greenwich prime meridian**, is a clue to its national origin. The archive’s [Erdkarte in Mercators Projection](/map/erdkarte-in-mercators-projection-zugleich-als-karte-v-au-a97d62/) from Stieler’s *Schul-Atlas* (c. 1853) places America at the centre; the five editions of the [Chart of the World on Mercator’s Projection](/map/chart-of-the-world-on-mercators-projection-c91997/) from Gotha use Greenwich as their prime meridian and add wind charts, magnetic declination lines and steamship routes.

## Projections in the archive

The [World Maps & Planispheres collection](/collections/world-maps/) lets you see the Mercator tradition at work in nineteenth-century sheets: the [Chart of the World on Mercator’s Projection (1863)](/map/chart-of-the-world-on-mercators-projection-c91997/), its expanded [1873](/map/chart-of-the-world-on-mercators-projection-82643d/) and [1882](/map/chart-of-the-world-on-mercators-projection-28e697/) editions, and Stieler’s [Erdkarte in Mercators Projection (c. 1853)](/map/erdkarte-in-mercators-projection-zugleich-als-karte-v-au-a97d62/). For a contrast in purpose, the [Orbis terrarum antiquus (1884)](/map/orbis-terrarum-antiquus-in-scholarum-usum-descriptus-b78112/) applies world mapping to the ancient world for schools.

## Continue exploring

The [world maps topic hub](/blog/topics/world-maps/) collects all four guides in this series. For the wider story, read [The History of World Maps](/blog/history-of-world-maps/); for the myths and phantom places that old world maps showed, see [Terra Australis to El Dorado](/blog/mythical-places-on-old-world-maps/); and for practical advice on choosing a map for your wall, see [How to Choose a Vintage World Map](/blog/vintage-world-maps-buying-guide/). To understand how the projection that started it all came about, read the [biography of Gerardus Mercator](/blog/gerardus-mercator/).

Every flat map of the world is a bargain with reality. The value of understanding projections is not to find the one “true” map — there is no such thing — but to know exactly what bargain each map has struck, and why.

# 3D site model

Archaeological sites of Romania in 3D, on airborne LiDAR, to be outlined, measured and compared with satellite pictures.

## [Open the page](https://obuobuhub.github.io/lidar-site-3d/)

It runs in your browser, on a computer, a tablet or a phone, with nothing to install, in English or
[Romanian](https://obuobuhub.github.io/lidar-site-3d/?lang=ro).

[![A profile across Sarmizegetusa Regia](assets/profile.jpg)](https://obuobuhub.github.io/lidar-site-3d/)

Search for a village or type coordinates (Stereo 70 or WGS 84), then choose the site on the map, which shows the finest terrain model published
for every place: a block of 250 m to 2 km of its ground stands up in 3D.

- **LiDAR and satellite.** The ground wears its relief or the satellite picture, the latest or an earlier one, and a slider shows one beside
  the other. The local relief can colour both: red above the landform, blue below it. Seen from above, the block is a map with its scale.
- **Measuring, along and up.** A profile gives the horizontal and the slope distance, the level difference, the slope, the azimuth and the
  section of the ground, in which any two points can be measured again. An outline gives the area, the perimeter, the length and width,
  the height above its base and the volume. A point gives its coordinates and its altitude.
- **Clearer terrain.** The micro-relief can be raised while the landform stays as it is, and the surface smoothed while its banks stay sharp.
  Vertical exaggeration and contours are set beside them.
- **Hillshade.** The azimuth and the elevation of the light are set in degrees, and the relief casts its shadows: a low light brings out mounds,
  banks and ditches, on the relief and on the satellite picture. Multidirectional hillshade lights the site from four directions at once.
- **Files.** A picture with its measures and sources (PNG), what was drawn, for QGIS (GeoJSON), Google Earth (KML) and CAD (DXF), a table of
  coordinates (CSV), the terrain model (GeoTIFF) where its heights are published, and a solid for 3D printing (STL). Outlines in GeoJSON
  and KML can be opened and edited.

[![An outline and its measures](assets/outline.jpg)](https://obuobuhub.github.io/lidar-site-3d/)

What you draw stays in your browser. A site can be opened by its address:
[`?e=368255&n=459468&size=500&name=Sarmizegetusa+Regia`](https://obuobuhub.github.io/lidar-site-3d/?e=368255&n=459468&size=500&name=Sarmizegetusa+Regia),
with Stereo 70 coordinates in metres (EPSG:3844) and a size of 250, 500, 1000 or 2000.

## Heights

| Where | What the heights are |
|---|---|
| Dolj, Gorj, Mehedinți, Caraș-Severin | LAKI III: means of 2 m, with the finer detail taken from the same survey, shaded at 0.9 m |
| Arad, Bihor, Hunedoara, part of Alba | LAKI II: points of 0.8 m, cleared of the lines that a change of grid had left every 20 m |
| The rest of Romania | Approximate, worked back from shaded pictures and marked with ≈. They are as a rule too low: a mound shows about six tenths of its height (median of 51 mounds) |

Everything is measured on these heights, whatever the exaggeration, the micro-relief or the smoothing of the view.

## Methods

- **Local relief:** the height above or below the landform, as in the local relief model [1]. The landform is a plane fitted around every
  point to the ground within 60 m, or less on broken land, down to 20 m, where what stands out of it weighs less (Tukey's weights). This
  keeps a mound from drawing a false ditch around itself.
- **Standard light:** one lamp at the upper left of the view, soft shadows and the sky-view factor [2], blended into one picture [3].
- **Hillshade:** the analytical hillshade of the surface with its vertical exaggeration, under a light fixed to the ground, as a share of what level
  ground receives, and the shadows cast by what stands out of the landform. Below 20° only these shadows still grow: the slopes stay lit as at
  20°. Multidirectional hillshade has lights at azimuths of 225°, 270°, 315° and 360° [4], weighted by the way the slope faces, as in QGIS and
  GDAL.
- **Detail of LAKI III:** the slopes seen in the shaded pictures are turned back into heights by least squares, and every mean of 2 m stays as it
  was measured, to within 1 cm.
- **Lines in LAKI II:** on the way from a 1 m UTM grid to Stereo 70, each height had gone to the nearest point, up to half a metre away.
  Both grids are known, so each height is put back in its place.
- **Micro-relief:** what stands out of the landform is raised, faint forms by the whole factor, those of 2.5 m by about half of it: a bank shows on a
  mountain side before its ravines turn into spikes.
- **Smoothing:** the directions that neighbouring cells face are evened out, except across sharp edges [5].

1. Hesse, R. (2010). LiDAR-derived Local Relief Models – a new tool for archaeological prospection. *Archaeological Prospection* 17(2), 67–72.
   https://doi.org/10.1002/arp.374
2. Zakšek, K., Oštir, K., Kokalj, Ž. (2011). Sky-View Factor as a Relief Visualization Technique. *Remote Sensing* 3(2), 398–415.
   https://doi.org/10.3390/rs3020398
3. Kokalj, Ž., Somrak, M. (2019). Why Not a Single Image? Combining Visualizations to Facilitate Fieldwork and On-Screen Mapping.
   *Remote Sensing* 11(7), 747. https://doi.org/10.3390/rs11070747
4. Mark, R. K. (1992). Multidirectional, oblique-weighted, shaded-relief image of the Island of Hawaii. *U.S. Geological Survey Open-File
   Report* 92-422. https://doi.org/10.3133/ofr92422
5. Lindsay, J. B., Francioni, A., Cockburn, J. M. H. (2019). LiDAR DEM Smoothing and the Preservation of Drainage Features.
   *Remote Sensing* 11(16), 1926. https://doi.org/10.3390/rs11161926

## Data and credits

- **Terrain:** *LAKI III* airborne LiDAR, © ANCPI, from [`tumulus-lidar-tiles`](https://github.com/ObuObuHub/tumulus-lidar-tiles). *LAKI II*
  airborne LiDAR, © ANCPI, from [Mapterhorn](https://mapterhorn.com/attribution), under the Romanian Open Government License (OGL-ROU-1.0).
  The detail of LAKI III and the relief of the rest of Romania are read from
  [*RO-LiDAR GeoQuickView*](https://experience.arcgis.com/experience/a48e1284ad9f4b4cb8bb75bd96f57d49/page/webapp), A. Hegyi
  ([arXiv:2606.08876](https://arxiv.org/abs/2606.08876)), data © ANCPI, as needed. The broad shape of the land comes from
  [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen), produced using Copernicus data and information funded by the
  European Union (EU-DEM), and SRTM, courtesy of the U.S. Geological Survey.
- **Satellite pictures:** powered by [Esri](https://www.esri.com), the earlier ones from its
  [World Imagery Wayback](https://livingatlas.arcgis.com/wayback/) archive.
- **Names of places** (`names.json`, ODbL) and place search: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. The map is
  drawn with [Leaflet](https://leafletjs.com).
- The page shares its look and part of its code with the [mound and enclosure scanner](https://github.com/ObuObuHub/mound-enclosure-scanner).
- Author: **Chiper-Leferman Andrei** (ObuObuHub).

## License

Code: **MIT** ([LICENSE](LICENSE)). Documentation and figures: **CC-BY-4.0**, with attribution to Chiper-Leferman Andrei.

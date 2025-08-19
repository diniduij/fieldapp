// 1. IndexedDB using Dexie
const db = new Dexie("FieldAppDB");
db.version(1).stores({
  observations: 'temp_id, landuse_id, crop, season, area_ha, expected_yield, synced'
});

// 2. OpenLayers Map
proj4.defs("EPSG:4326","+proj=longlat +datum=WGS84 +no_defs");
proj4.defs("EPSG:3857","+proj=merc +datum=WGS84 +units=m +no_defs");
ol.proj.proj4.register(proj4);

const map = new ol.Map({
  target: 'map',
  layers: [
    new ol.layer.Tile({ source: new ol.source.OSM() }),
    new ol.layer.Tile({
      source: new ol.source.TileWMS({
        url: 'http://your-geoserver/geoserver/wms',  // UPDATE with your GeoServer URL
        params: {'LAYERS':'nwp2:land_parcels', 'TILED':true},
        serverType: 'geoserver',
        crossOrigin: 'anonymous'
      })
    })
  ],
  view: new ol.View({ center: ol.proj.fromLonLat([80,7.5]), zoom:7 })
});

// 3. Get landuse_id on map click
map.on('singleclick', function(evt){
  const viewResolution = map.getView().getResolution();
  const wmsSource = map.getLayers().item(1).getSource();
  const url = wmsSource.getFeatureInfoUrl(
      evt.coordinate,
      viewResolution,
      'EPSG:3857',
      {'INFO_FORMAT':'application/json'}
  );

  if(url){
    fetch(url)
    .then(r => r.json())
    .then(data => {
      if(data.features && data.features.length>0){
        const landuse_id = data.features[0].properties.landuse_id;
        document.getElementById('landuse_id').value = landuse_id;
        document.getElementById("output").textContent = `Selected landuse_id: ${landuse_id}`;
      }
    });
  }
});

// 4. Save form attributes offline
document.getElementById('attrForm').onsubmit = async function(e){
  e.preventDefault();
  const record = {
    temp_id: crypto.randomUUID(),
    landuse_id: document.getElementById('landuse_id').value,
    crop: document.getElementById('crop').value,
    season: document.getElementById('season').value,
    area_ha: parseFloat(document.getElementById('area_ha').value),
    expected_yield: parseFloat(document.getElementById('expected_yield').value),
    synced: 0
  };
  await db.observations.add(record);
  document.getElementById("output").textContent = "Saved offline!";
  e.target.reset();
};

// 5. Sync to PostgreSQL via PHP
document.getElementById('syncBtn').onclick = async function(){
  const unsynced = await db.observations.where('synced').equals(0).toArray();
  if(unsynced.length === 0) { alert("No data to sync"); return; }

  fetch('sync.php', {
    method:'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({records: unsynced})
  })
  .then(r => r.json())
  .then(async res => {
    if(res.status==='ok'){
      for(const r of unsynced){
        await db.observations.update(r.temp_id, {synced:1});
      }
      alert("Sync complete ✅");
    }
  });
};

<?php
header("Content-Type: application/json");

// Read JSON from POST
$data = json_decode(file_get_contents("php://input"), true);

// Connect to PostgreSQL
$conn = pg_connect("host=localhost dbname=nwp user=postgres password=yourpass");

foreach($data['records'] as $rec){
    $landuse_id = pg_escape_string($rec['landuse_id']);
    $crop = pg_escape_string($rec['crop']);
    $season = pg_escape_string($rec['season']);
    $area_ha = floatval($rec['area_ha']);
    $expected_yield = floatval($rec['expected_yield']);

    $sql = "INSERT INTO landuse.paddy (landuse_id, variety, season, area_ha, expected_yield)
            VALUES ('$landuse_id', '$crop', '$season', $area_ha, $expected_yield)
            ON CONFLICT DO NOTHING";

    pg_query($conn, $sql);
}

echo json_encode(["status"=>"ok"]);
?>

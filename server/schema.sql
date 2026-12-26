BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS parcel (
 id integer PRIMARY KEY, survey text UNIQUE NOT NULL, village text NOT NULL, district text NOT NULL,
 area numeric(7,2) NOT NULL CHECK (area>0), land_use text NOT NULL, owner text NOT NULL,
 review boolean NOT NULL, terrain text NOT NULL, boundary geometry(Polygon,4326) NOT NULL
);
-- Construct equal-area square demonstration parcels in UTM 44N before transforming to WGS84.
WITH seed(id,survey,village,district,area,land_use,owner,review,terrain,lat,lon) AS (VALUES
 (1,'125/2A','Omalur','Salem',2.48,'Agricultural','Sample owner A',false,'omalur',11.746,78.034),
 (2,'84/1B','Thondamuthur','Coimbatore',1.32,'Residential','Sample owner B',false,'thondamuthur',10.985,76.808),
 (3,'216/3','Melur','Madurai',3.75,'Agricultural','Sample owner C',true,'melur',10.046,78.316),
 (4,'72/4C','Lalgudi','Tiruchirappalli',1.86,'Agricultural','Sample owner D',false,'lalgudi',10.878,78.820),
 (5,'109/1','Perundurai','Erode',0.94,'Residential','Sample owner E',true,'perundurai',11.280,77.576),
 (6,'43/2B','Orathanadu','Thanjavur',4.16,'Agricultural','Sample owner F',false,'orathanadu',10.624,79.249)
), metres AS (SELECT *,ST_Transform(ST_SetSRID(ST_MakePoint(lon,lat),4326),32644) AS pt,
 sqrt(area*4046.8564224)/2 AS half FROM seed)
INSERT INTO parcel SELECT id,survey,village,district,area,land_use,owner,review,terrain,
 ST_Transform(ST_MakeEnvelope(ST_X(pt)-half,ST_Y(pt)-half,ST_X(pt)+half,ST_Y(pt)+half,32644),4326)
 FROM metres ON CONFLICT(id) DO NOTHING;
GRANT SELECT ON parcel TO landiq_app;
COMMIT;
CREATE TABLE IF NOT EXISTS deed_version (
 survey text REFERENCES parcel(survey), version integer NOT NULL,
 content text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(survey,version)
);
GRANT SELECT,INSERT ON deed_version TO landiq_app;
GRANT UPDATE ON parcel TO landiq_app;

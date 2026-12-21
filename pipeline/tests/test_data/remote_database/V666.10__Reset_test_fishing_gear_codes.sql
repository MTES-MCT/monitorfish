DELETE FROM fishing_gear_codes;

INSERT INTO fishing_gear_codes
(fishing_gear_code, fishing_gear, fishing_gear_category, control_type)
VALUES
('PS', 'Sennes coulissantes', 'Filets tournants', 'NET'),
('PS1', 'Sennes coulissantes manœuvrées par un navire', 'Filets tournants', 'NET'),
('OTT', 'Chaluts jumeaux à panneaux', 'Chaluts', 'OTT'),
('OTM', 'Chaluts pélagiques à panneaux', 'Chaluts', 'TRAWL'),
('OTB', 'Chaluts de fond à panneaux', 'Chaluts', 'TRAWL'),
('DRB', 'Dragues remorquées par bateau', 'Dragues', 'DREDGE'),
('GTR', 'Trémails', 'Filets maillants et filets emmêlants', 'NET'),
('GNS', 'Filets maillants calés (ancrés)', 'Filets maillants et filets emmêlants', 'NET'),
('LLS', 'Palangres calées', 'Palangres', 'LINE');

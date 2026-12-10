ALTER TABLE mission_actions
    ADD COLUMN weighing_derogation VARCHAR(20),
    ADD COLUMN weighing_derogation_type VARCHAR(50),
    ADD COLUMN weighing_derogation_valid VARCHAR(20),
    ADD COLUMN goods_destination VARCHAR(50),
    DROP COLUMN weighing_operations_monitored_by_inspectors;

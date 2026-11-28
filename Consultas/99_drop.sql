SET DEFINE OFF
BEGIN
  FOR j IN (SELECT job_name FROM user_scheduler_jobs) LOOP
    DBMS_SCHEDULER.DROP_JOB(job_name => j.job_name, force => TRUE);
  END LOOP;
  FOR v IN (SELECT view_name FROM user_views) LOOP
    EXECUTE IMMEDIATE 'DROP VIEW "' || v.view_name || '"';
  END LOOP;
  FOR t IN (SELECT table_name FROM user_tables WHERE table_name NOT LIKE 'BIN$%') LOOP
    EXECUTE IMMEDIATE 'DROP TABLE "' || t.table_name || '" CASCADE CONSTRAINTS PURGE';
  END LOOP;
  FOR o IN (SELECT object_name, object_type FROM user_objects
             WHERE object_type IN ('PROCEDURE','FUNCTION','PACKAGE','SEQUENCE','TYPE')
               AND object_name NOT LIKE 'ISEQ$$%') LOOP
    IF o.object_type = 'TYPE' THEN
      EXECUTE IMMEDIATE 'DROP TYPE "' || o.object_name || '" FORCE';
    ELSE
      EXECUTE IMMEDIATE 'DROP ' || o.object_type || ' "' || o.object_name || '"';
    END IF;
  END LOOP;
END;
/
SELECT object_type, COUNT(*) AS restantes FROM user_objects GROUP BY object_type;
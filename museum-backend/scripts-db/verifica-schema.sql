-- Controllo dello schema prima del passaggio a Flyway (solo lettura: non modifica nulla).
-- Uso (database in Docker, dalla cartella principale del progetto; la password la prende il container
-- dalle sue variabili d'ambiente, non va scritta):
--   docker exec -i museum-mysql sh -c "mysql -N -uroot -p$MYSQL_ROOT_PASSWORD $MYSQL_DATABASE" < museum-backend\scripts-db\verifica-schema.sql > schema-attuale.txt
--   fc /W schema-attuale.txt museum-backend\scripts-db\schema-atteso.txt
-- Confronta il risultato con scripts-db/schema-atteso.txt: se le righe coincidono, lo schema e' identico
-- a quello della migrazione V1 e si puo' fare la baseline in sicurezza.

SELECT CONCAT('COLONNA ', table_name, '.', column_name, ' ', column_type, ' ',
              IF(is_nullable = 'YES', 'NULL', 'NOT NULL'),
              IF(column_default IS NULL, '', CONCAT(' DEFAULT ', column_default)),
              IF(extra = '', '', CONCAT(' ', extra))) AS riga
FROM information_schema.columns
WHERE table_schema = DATABASE() AND table_name <> 'flyway_schema_history'
UNION ALL
SELECT CONCAT('INDICE ', table_name, '.', index_name, IF(non_unique = 0, ' UNIQUE', ''), ' (',
              GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ','), ')')
FROM information_schema.statistics
WHERE table_schema = DATABASE() AND table_name <> 'flyway_schema_history'
GROUP BY table_name, index_name, non_unique
UNION ALL
SELECT CONCAT('CHIAVE_ESTERNA ', k.table_name, '.', k.constraint_name, ' (', k.column_name, ') -> ',
              k.referenced_table_name, '(', k.referenced_column_name, ')')
FROM information_schema.key_column_usage k
WHERE k.table_schema = DATABASE() AND k.referenced_table_name IS NOT NULL
ORDER BY riga;

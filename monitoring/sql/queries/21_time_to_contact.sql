-- title: Воронка: время до контакта
-- description: Медиана и p90 времени от первого события до контактного действия, минуты.
-- section: funnel
-- display: ActionsTable
-- date_range: -90d

WITH per_person AS (
    SELECT
        person_id,
        min(timestamp) AS t_first,
        if(countIf(event IN ({{contact_events}})) = 0,
           NULL,
           minIf(timestamp, event IN ({{contact_events}}))) AS t_contact
    FROM events
    WHERE timestamp >= now() - INTERVAL 90 DAY
      AND {filters}
    GROUP BY person_id
),
durations AS (
    SELECT
        person_id,
        dateDiff('second', t_first, t_contact) / 60 AS minutes_to_contact
    FROM per_person
    WHERE t_contact IS NOT NULL
)
SELECT
    count() AS people_with_contact,
    round(quantile(0.5)(minutes_to_contact), 1) AS median_minutes,
    round(quantile(0.9)(minutes_to_contact), 1) AS p90_minutes
FROM durations
LIMIT 10

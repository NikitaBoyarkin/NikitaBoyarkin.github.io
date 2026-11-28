-- title: Здоровье: боты и автоматизация
-- description: Классификация трафика $virt_traffic_type и имена ботов по объёму событий.
-- section: health
-- display: ActionsBarValue
-- date_range: -30d

SELECT
    coalesce(nullIf(toString(properties.$virt_traffic_type), ''), '(unclassified)') AS traffic_type,
    coalesce(nullIf(toString(properties.$virt_bot_name), ''), '(none)') AS bot_name,
    count() AS events,
    uniq(person_id) AS people
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND {filters}
GROUP BY traffic_type, bot_name
ORDER BY events DESC
LIMIT 100

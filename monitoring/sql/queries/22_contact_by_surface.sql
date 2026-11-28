-- title: Воронка: контактные события по поверхности
-- description: Каждый контактный канал × surface × locale — где именно сработал CTA.
-- section: funnel
-- display: ActionsBarValue
-- date_range: -90d

SELECT
    event AS contact_event,
    coalesce(nullIf(toString(properties.surface), ''), '(none)') AS surface,
    coalesce(nullIf(toString(properties.locale), ''), '(none)') AS locale,
    count() AS clicks,
    uniq(person_id) AS people
FROM events
WHERE event IN ({{contact_events}})
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY contact_event, surface, locale
ORDER BY clicks DESC
LIMIT 200

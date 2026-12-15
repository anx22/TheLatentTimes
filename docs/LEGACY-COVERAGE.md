# Zuordnung der GitHub-Roadmap zum Ersatz

62 Aufgaben aus [TRACKING](https://github.com/anx22/TheLatentTimes/blob/main/docs/rewrite/TRACKING.md). Der Status beschreibt ausschließlich den Ersatzkandidaten.

| Referenz | Idee | Behandlung im Ersatz |
|---|---|---|
| T-1.0.1 | Gemini-Actions absichern | Convex-Brücke geprüft. Rollen am unabhängigen Host offen. |
| T-1.0.2 | Netlify-Key-Hygiene | Server-Geheimnis vorbereitet. Rotation und Host-Konfiguration beim Anschluss. |
| T-1.0.3 | Embedding-Dim-Guard | Vektordimension und Versionsfilter implementiert. |
| T-1.0.4 | Echtes Prod-Deployment | Privaten Beta-Wechsel proben, dann Anschluss und Umschaltung. |
| T-1.1.1 | Agenten-Schicht extrahieren | Gemeinsame Übergänge vorhanden. Agenten-Ausführung serverseitig als Folgeschritt. |
| T-1.1.2 | Cron reused Schicht | Plan und Desk teilen Endpunkte. Ausführungsdienst mit Wiederaufnahme geplant. |
| T-1.1.3 | Freigabe-Queue (drafts.status) | Stufen A–D samt Desk-Entscheidungen vorhanden. |
| T-1.1.4 | Lauf-Deduplizierung | Anfrage- und Revisionsschutz vorhanden. Lauf-ID und Sperre geplant. |
| T-1.2.0 | Design-Baseline | Neue Zeitung ist Designbasis. |
| T-1.2.1 | Echte Metriken | Feed-Metriken und Ereignisse vorhanden. Kostentelemetrie geplant. |
| T-1.2.2 | Darkroom-Bild propagieren | Bild-Upload und Bildauswahl vorhanden. End-to-End-Abnahme im privaten Teststand. |
| T-1.2.3 | Grid-Layout persistieren | Layout je Story gespeichert. Grid-Komposition geplant. |
| T-1.2.4 | Schein-Metriken entfernen | Nur sichtbare Befunde nutzen. Telemetrie auf tatsächliche Daten stützen. |
| T-1.2.5 | Legal-Gate koppeln | Freigabe prüft Belege und offene Blocker. Rechtliche Spezialfälle als menschliche Entscheidung. |
| T-1.2.6 | issues.content-Validator | Bestehender Ausgabe-Snapshot intakt. Separates, strukturiertes Ausgabe-Schema geplant. |
| T-1.2.7 | NewsroomProvider-Scope | Reader- und Desk-Projektion vorhanden. Page- und Lauf-Abfragen weiter eingrenzen. |
| T-1.2.8 | Pause/Resume echt | Pause und transaktionale Revisionssperre vorhanden. |
| T-1.3.1 | Provenienz-Panel (light) | Quellenursprung und Belege am Absatz vorhanden. |
| T-1.4.0 | Cockpit-UX-Audit + Richtung | Neue Oberfläche als Referenz. Private Beta auf Desktop und Mobil prüfen. |
| T-1.4.1 | Editorial-Token-Fundament + Primitives | Neue Designbasis vorhanden. Gemeinsame Layout- und Typografiewerte bei Ausbau pflegen. |
| T-1.4.2 | Shell + Navigation umskinnen | Zeitungs- und Desk-Navigation vorhanden. |
| T-1.4.3 | Räume umskinnen + Defekte (①–⑧) | Stationen vorhanden, echte Live-Ansicht als nächster Ausbau. |
| T-2.1.1 | Deterministisches Gruppieren | Deterministisches Titelmatching livefähig, Vektor-Ranking vorbereitet. |
| T-2.1.2 | LLM nur Benennen | Clustering unabhängig von generierten Namen. Generierte Benennung erst nach Zuordnung. |
| T-2.1.3 | Intent-Trace-Artefakt | Titel-Matchmethode, Score und URL im Ereignis. Vektor- und Herkunftsnachweis geplant. |
| T-2.1.4 | Dormante Agenten verdrahten | Rollen anhand echter Aufträge und Ergebnisse verdrahten. |
| T-2.2.1 | centroid_embedding befüllen | Zentroid je versioniertem Cluster geplant. |
| T-2.2.2 | getNewsClusters-Limit | Vektorkandidaten begrenzt. Desk-Sammlung paginieren. |
| T-2.2.3 | drafts.storyId typisieren | Stabile Story-IDs und eingebettete Versionen. Fremdbeziehungen bei Normalisierung. |
| T-2.3.1 | Mehr-Runden-Debatte | Getrennte Prüfung vorhanden. Zweite Debattenrunde nach starkem Einwand geplant. |
| T-2.3.2 | Personas differenziert | Stationen vorhanden. Rollen mit klar unterschiedlichen Aufträgen ausarbeiten. |
| T-2.4.1 | Volle Provenienz-Kette | Absatzbelege vorhanden. Signal, Claim und Revision durchgängig verknüpfen. |
| T-2.5.1 | Validatoren (Rest v.any) | Typisiertes Desk-API-Schema und Speichergrenzen. Fachobjekte schrittweise normalisieren. |
| T-2.5.2 | @ts-nocheck entfernen | Kandidat mit TypeScript-Check. Neue Module typisiert. |
| T-2.6.1 | Signal-Cache | Vektorcache nach Signal, Fingerprint und Modellversion vorbereitet. Ingestion-Anbindung offen. |
| T-2.6.2 | Token-Telemetrie ehrlich | Modellkosten pro Lauf nach Provider erfassen. Teilwerte markieren. |
| T-3.1.1 | Live-Aktivitätsstrom | Unter `#watch` alle 15 Sekunden aktualisiert. Acht Stationsfilter, anonymisierte laufende Arbeit, Story Files und steuerbares Replay mit echten Zeitabständen im Protokoll. |
| T-3.1.2 | Fünf Räume als Bühne | Stationen und Logs vorhanden. Gezielte Live-Updates und Personenprofile aus Laufdaten ausbauen. |
| T-3.1.3 | Agenten als Charaktere | Stationen und Logs vorhanden. Gezielte Live-Updates und Personenprofile aus Laufdaten ausbauen. |
| T-3.2.1 | Draft-Versionierung | Vergleich veröffentlichter Fassungen und gezielt freigegebener Entwurfsauszüge unter #watch/ID/changes. Auswahl und Rücknahme am Writing Desk. |
| T-3.2.2 | Critics' Corner sichtbar | Prüfbogen unter #watch/ID/proof mit fünf Einzelwerten, getrennten Prüfeinträgen und signierten Abrufbelegen. Agentenidentität bleibt Selbstauskunft. |
| T-3.3.0 | Identität/Governance | Private Eingriffe vorhanden. Rollenbasiertes Kuratieren und Leserimpulse geplant. |
| T-3.3.1 | Signal boosten/Angle | Private Eingriffe vorhanden. Rollenbasiertes Kuratieren und Leserimpulse geplant. |
| T-3.3.2 | In Debatte mitstimmen | Private Eingriffe vorhanden. Rollenbasiertes Kuratieren und Leserimpulse geplant. |
| T-3.3.3 | Queue mitkuratieren | Private Eingriffe vorhanden. Rollenbasiertes Kuratieren und Leserimpulse geplant. |
| T-3.4.0 | Zeitreihen-Design | Versionierter Vektorindex vorbereitet. Themenzeitlinien vor interaktiver Karte. |
| T-3.4.1 | Embeddings sichtbar | Versionierter Vektorindex vorbereitet. Themenzeitlinien vor interaktiver Karte. |
| T-3.4.2 | Leser-Karte (UI) | Versionierter Vektorindex vorbereitet. Themenzeitlinien vor interaktiver Karte. |
| T-3.5.1 | Altitude-Tagging | Chronikstufen kennzeichnen und Test-Rückblick aus gespeicherten Ausgaben generieren. |
| T-3.5.2 | Meta-Ausgaben-Generator | Chronikstufen kennzeichnen und Test-Rückblick aus gespeicherten Ausgaben generieren. |
| T-3.6.1 | Art-Direction-Profile | Bild- und Layoutwahl vorhanden. Moodboards und konfigurierbare Heftkomposition geplant. |
| T-3.6.2 | Komponierbares Layout | Bild- und Layoutwahl vorhanden. Moodboards und konfigurierbare Heftkomposition geplant. |
| T-4.0.1 | Plattform-Spike | Plattformanschluss nach privater Beta entscheiden. |
| T-4.1.1 | Outbound-Modell + Queue | Separaten Export-Entwurf und Freigabe je Zielkanal planen. |
| T-4.1.2 | Freigabe-UI (Outbound) | Separaten Export-Entwurf und Freigabe je Zielkanal planen. |
| T-4.2.1 | Story-Post-Drafter | Posts und Antworten mit belegtem Artikelursprung als Entwurf vorbereiten. |
| T-4.2.2 | Thread-Reply-Drafter | Posts und Antworten mit belegtem Artikelursprung als Entwurf vorbereiten. |
| T-4.3.1 | Submission-Inbox | Tipps vorhanden. Moderationsstatus, Attribution und redaktionelle Rückmeldung planen. |
| T-4.3.2 | Moderation/Gate | Tipps vorhanden. Moderationsstatus, Attribution und redaktionelle Rückmeldung planen. |
| T-4.3.3 | Attribution + Debatte | Tipps vorhanden. Moderationsstatus, Attribution und redaktionelle Rückmeldung planen. |
| T-4.4.1 | Digest-Generator | Web-Digest vorbereiten. Versand erst bei eigener späterer Anbindung. |
| T-4.4.2 | Zustellung Web/E-Mail | Web-Digest vorbereiten. Versand erst bei eigener späterer Anbindung. |

### Verification update · 15 December 2026

T-2.3.1, T-2.3.2 and T-2.4.1 now include a mandatory independent style finding, source-to-passage ledger, signed challenge for each reviewer, return to editing on objection, and a private quality log with repeatable controls. The original source reader still carries responsibility for semantic verification. A separate identity provider and automatic truth determination are outside this implementation.

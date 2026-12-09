-- V1: schema iniziale del database (MySQL 8).
--
-- Riproduce esattamente lo schema che Hibernate creava con "ddl-auto: update" (stesse tabelle, colonne, tipi,
-- vincoli e nomi dei vincoli), cosi' un database nuovo creato da questa migrazione e un database gia' esistente
-- sono identici.
--
-- ATTENZIONE: questo script si esegue SOLO su un database vuoto (primo avvio).
-- Su un database gia' in uso non va eseguito: lo si segna come gia' applicato con la procedura di "baseline"
-- descritta in DECISIONS.md (variabile FLYWAY_BASELINE=true al primo avvio dopo il passaggio a Flyway).
-- Le modifiche future allo schema vanno in nuovi file V2__..., V3__..., mai modificando questo.

CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nome` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ruolo` enum('ADMIN','VISITATORE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `stato` enum('ATTIVO','SOSPESO') COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tours` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `capienza` int NOT NULL,
  `descrizione` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `durata_min` int NOT NULL,
  `prezzo` decimal(8,2) NOT NULL,
  `titolo` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tariffe` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `predefinita` bit(1) NOT NULL,
  `sconto_percentuale` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKbf9s4ky5xxj6t1cypxgc93k39` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tour_slots` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `attivo` bit(1) NOT NULL,
  `orario` time(6) NOT NULL,
  `tour_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_slot_tour_orario` (`tour_id`,`orario`),
  CONSTRAINT `FK8r9i89ebb2cnbd6s36l0aq24w` FOREIGN KEY (`tour_id`) REFERENCES `tours` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reservations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `codice` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `data_visita` date NOT NULL,
  `orario` time(6) NOT NULL,
  `stato` enum('ANNULLATA','CONFERMATA') COLLATE utf8mb4_unicode_ci NOT NULL,
  `tour_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKfwct4sodlnl9ry43njnspqq1o` (`codice`),
  KEY `idx_res_tour_data_orario` (`tour_id`,`data_visita`,`orario`),
  KEY `FKb5g9io5h54iwl2inkno50ppln` (`user_id`),
  CONSTRAINT `FK57rf27gu2ycqpy0b7tvdjbjjd` FOREIGN KEY (`tour_id`) REFERENCES `tours` (`id`),
  CONSTRAINT `FKb5g9io5h54iwl2inkno50ppln` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reservation_seats` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `data_visita` date NOT NULL,
  `numero_posto` int NOT NULL,
  `orario` time(6) NOT NULL,
  `prezzo_applicato` decimal(8,2) NOT NULL,
  `reservation_id` bigint NOT NULL,
  `tariffa_id` bigint NOT NULL,
  `tour_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_seat_slot_posto` (`tour_id`,`data_visita`,`orario`,`numero_posto`),
  KEY `FK755roqq37bto59vxaxis9x3nt` (`reservation_id`),
  KEY `FKl5tia9au0mkmql5x6l3fnfuy0` (`tariffa_id`),
  CONSTRAINT `FK755roqq37bto59vxaxis9x3nt` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`),
  CONSTRAINT `FKgvsxrxiesik6y3nwfacvmyvpn` FOREIGN KEY (`tour_id`) REFERENCES `tours` (`id`),
  CONSTRAINT `FKl5tia9au0mkmql5x6l3fnfuy0` FOREIGN KEY (`tariffa_id`) REFERENCES `tariffe` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- reservation_id puo' essere NULL: i feedback lasciati prima dell'introduzione del campo non hanno una visita
-- collegata. Il vincolo UNIQUE ammette piu' valori NULL e impedisce due feedback per la stessa visita.
CREATE TABLE `feedback` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `commento` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `voto` int NOT NULL,
  `tour_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `reservation_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_feedback_prenotazione` (`reservation_id`),
  KEY `FKtltjl23kr9e0eensckf2dv0ug` (`tour_id`),
  KEY `FKpwwmhguqianghvi1wohmtsm8l` (`user_id`),
  CONSTRAINT `FKjjs5twfovpigo8oo7r876ytok` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`),
  CONSTRAINT `FKpwwmhguqianghvi1wohmtsm8l` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKtltjl23kr9e0eensckf2dv0ug` FOREIGN KEY (`tour_id`) REFERENCES `tours` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- user_id senza chiave esterna: e' cosi' anche nello schema esistente (la sessione e' legata all'utente solo
-- tramite l'identificativo). Non la aggiungo qui per non rendere diverso un database nuovo da uno esistente.
CREATE TABLE `sessioni` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `creata_il` datetime(6) NOT NULL,
  `revocata` bit(1) NOT NULL,
  `scade_il` datetime(6) NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

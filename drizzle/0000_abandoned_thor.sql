CREATE TABLE `puppy_rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`revision` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `puppy_rooms_expiry` ON `puppy_rooms` (`expires`);
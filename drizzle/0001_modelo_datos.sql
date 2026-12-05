CREATE TYPE "public"."aplica_a_sexo" AS ENUM('AMBOS', 'MASCULINO', 'FEMENINO');--> statement-breakpoint
CREATE TYPE "public"."estado_snapshot" AS ENUM('COMPLETO', 'FALLIDO');--> statement-breakpoint
CREATE TYPE "public"."modalidad" AS ENUM('PRESENCIAL', 'VIRTUAL', 'DISTANCIA');--> statement-breakpoint
CREATE TYPE "public"."nivel_formacion" AS ENUM('TECNICO', 'TECNOLOGICO', 'UNIVERSITARIO');--> statement-breakpoint
CREATE TYPE "public"."sector" AS ENUM('OFICIAL', 'PRIVADO');--> statement-breakpoint
CREATE TYPE "public"."unidad_edad" AS ENUM('DIAS', 'ANIOS');--> statement-breakpoint
CREATE TABLE "dataset_snapshot" (
	"id" serial PRIMARY KEY NOT NULL,
	"fuente" varchar(60) NOT NULL,
	"dataset_id" varchar(120) NOT NULL,
	"fecha_corte" date NOT NULL,
	"hash_sha256" char(64) NOT NULL,
	"filas" integer NOT NULL,
	"estado" "estado_snapshot" NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dataset_snapshot_filas_no_negativas" CHECK ("dataset_snapshot"."filas" >= 0)
);
--> statement-breakpoint
CREATE TABLE "municipio" (
	"codigo_dane" char(5) PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"codigo_departamento" char(2) NOT NULL,
	"departamento" text NOT NULL,
	CONSTRAINT "municipio_codigo_dane_formato" CHECK ("municipio"."codigo_dane" ~ '^[0-9]{5}$'),
	CONSTRAINT "municipio_departamento_coherente" CHECK (left("municipio"."codigo_dane", 2) = "municipio"."codigo_departamento")
);
--> statement-breakpoint
CREATE TABLE "colegio_saber11" (
	"codigo_dane_sede" varchar(15) NOT NULL,
	"periodo_icfes" varchar(10) NOT NULL,
	"codigo_dane_municipio" char(5) NOT NULL,
	"nombre" text NOT NULL,
	"sector" "sector" NOT NULL,
	"puntaje_global" numeric(5, 2) NOT NULL,
	"numero_evaluados" integer,
	"fuente" varchar(120) NOT NULL,
	"dataset_snapshot_id" integer,
	CONSTRAINT "colegio_saber11_codigo_dane_sede_periodo_icfes_pk" PRIMARY KEY("codigo_dane_sede","periodo_icfes"),
	CONSTRAINT "colegio_puntaje_rango" CHECK ("colegio_saber11"."puntaje_global" BETWEEN 0 AND 500)
);
--> statement-breakpoint
CREATE TABLE "programa_superior" (
	"codigo_snies" varchar(12) NOT NULL,
	"codigo_dane_municipio" char(5) NOT NULL,
	"institucion" text NOT NULL,
	"nombre_programa" text NOT NULL,
	"nivel_formacion" "nivel_formacion" NOT NULL,
	"modalidad" "modalidad" NOT NULL,
	"sector" "sector" NOT NULL,
	"fuente" varchar(120) NOT NULL,
	"dataset_snapshot_id" integer,
	CONSTRAINT "programa_superior_codigo_snies_codigo_dane_municipio_pk" PRIMARY KEY("codigo_snies","codigo_dane_municipio")
);
--> statement-breakpoint
CREATE TABLE "regla_tramite" (
	"codigo" varchar(60) PRIMARY KEY NOT NULL,
	"orden" integer NOT NULL,
	"nombre" text NOT NULL,
	"entidad" text NOT NULL,
	"rango_min" integer NOT NULL,
	"rango_max" integer NOT NULL,
	"unidad" "unidad_edad" NOT NULL,
	"aplica_a_sexo" "aplica_a_sexo" NOT NULL,
	"norma" text NOT NULL,
	"url_oficial" text NOT NULL,
	"version_catalogo" varchar(20) NOT NULL,
	"fecha_verificacion" date NOT NULL,
	CONSTRAINT "regla_rango_valido" CHECK ("regla_tramite"."rango_min" >= 0 AND "regla_tramite"."rango_min" <= "regla_tramite"."rango_max"),
	CONSTRAINT "regla_url_https" CHECK ("regla_tramite"."url_oficial" LIKE 'https://%')
);
--> statement-breakpoint
CREATE TABLE "documento_normativo" (
	"id" varchar(60) PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"norma" text NOT NULL,
	"entidad" text NOT NULL,
	"url_oficial" text NOT NULL,
	"fecha_descarga" date NOT NULL,
	"hash_sha256" char(64) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fragmento_normativo" (
	"id" serial PRIMARY KEY NOT NULL,
	"documento_id" varchar(60) NOT NULL,
	"orden" integer NOT NULL,
	"articulo" varchar(120),
	"texto" text NOT NULL,
	"embedding" vector(768),
	"tsv" "tsvector" GENERATED ALWAYS AS (to_tsvector('spanish', coalesce(articulo, '') || ' ' || texto)) STORED
);
--> statement-breakpoint
ALTER TABLE "colegio_saber11" ADD CONSTRAINT "colegio_saber11_codigo_dane_municipio_municipio_codigo_dane_fk" FOREIGN KEY ("codigo_dane_municipio") REFERENCES "public"."municipio"("codigo_dane") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "colegio_saber11" ADD CONSTRAINT "colegio_saber11_dataset_snapshot_id_dataset_snapshot_id_fk" FOREIGN KEY ("dataset_snapshot_id") REFERENCES "public"."dataset_snapshot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programa_superior" ADD CONSTRAINT "programa_superior_codigo_dane_municipio_municipio_codigo_dane_fk" FOREIGN KEY ("codigo_dane_municipio") REFERENCES "public"."municipio"("codigo_dane") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programa_superior" ADD CONSTRAINT "programa_superior_dataset_snapshot_id_dataset_snapshot_id_fk" FOREIGN KEY ("dataset_snapshot_id") REFERENCES "public"."dataset_snapshot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fragmento_normativo" ADD CONSTRAINT "fragmento_normativo_documento_id_documento_normativo_id_fk" FOREIGN KEY ("documento_id") REFERENCES "public"."documento_normativo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dataset_snapshot_fuente_idx" ON "dataset_snapshot" USING btree ("fuente","fecha_corte" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "municipio_nombre_idx" ON "municipio" USING btree ("nombre");--> statement-breakpoint
CREATE INDEX "colegio_municipio_puntaje_idx" ON "colegio_saber11" USING btree ("codigo_dane_municipio","puntaje_global" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "programa_filtros_idx" ON "programa_superior" USING btree ("codigo_dane_municipio","sector","nivel_formacion","modalidad");--> statement-breakpoint
CREATE INDEX "fragmento_embedding_hnsw_idx" ON "fragmento_normativo" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "fragmento_tsv_gin_idx" ON "fragmento_normativo" USING gin ("tsv");--> statement-breakpoint
CREATE INDEX "fragmento_documento_idx" ON "fragmento_normativo" USING btree ("documento_id","orden");
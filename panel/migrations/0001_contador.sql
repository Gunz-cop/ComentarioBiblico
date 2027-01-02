-- Hora local de Costa Rica, ISO sin zona.
CREATE TABLE detalle (
 hora TEXT NOT NULL, ruta TEXT NOT NULL, anterior TEXT,
 procedencia TEXT NOT NULL, dominio TEXT, pais TEXT, aparato TEXT, navegador TEXT,
 llegada INTEGER NOT NULL, primera_dia INTEGER NOT NULL, primera_semana INTEGER NOT NULL,
 primera_mes INTEGER NOT NULL, nueva INTEGER NOT NULL
);
CREATE INDEX detalle_hora ON detalle(hora);
CREATE TABLE personas (
 periodo TEXT NOT NULL, inicio TEXT NOT NULL, total INTEGER NOT NULL, nuevas INTEGER NOT NULL,
 PRIMARY KEY(periodo,inicio)
);
-- Una fila de total incluso en días sin vistas.
CREATE TABLE vistas (
 dia TEXT NOT NULL, dimension TEXT NOT NULL, valor TEXT NOT NULL, total INTEGER NOT NULL,
 PRIMARY KEY(dia,dimension,valor)
);
CREATE TABLE finales (dia TEXT NOT NULL,ruta TEXT NOT NULL,total INTEGER NOT NULL,PRIMARY KEY(dia,ruta));
CREATE TABLE pasos (dia TEXT NOT NULL,desde TEXT NOT NULL,hasta TEXT NOT NULL,total INTEGER NOT NULL,PRIMARY KEY(dia,desde,hasta));
CREATE TABLE lecturas (dia TEXT NOT NULL,ruta TEXT NOT NULL,programa TEXT NOT NULL,total INTEGER NOT NULL,PRIMARY KEY(dia,ruta,programa));
CREATE TABLE articulos (ruta TEXT PRIMARY KEY NOT NULL,cita TEXT NOT NULL,titulo TEXT NOT NULL,primera TEXT NOT NULL);
CREATE TABLE exclusiones (tipo TEXT NOT NULL,clave TEXT NOT NULL,PRIMARY KEY(tipo,clave));
CREATE TABLE excluidas (tipo TEXT NOT NULL,clave TEXT NOT NULL,dia TEXT NOT NULL,total INTEGER NOT NULL,
 PRIMARY KEY(tipo,clave,dia),FOREIGN KEY(tipo,clave) REFERENCES exclusiones(tipo,clave) ON DELETE CASCADE);

create table comentarios(
 id bigint generated always as identity primary key,
 noticia_id int not null,
 pai_id bigint references comentarios(id) on delete cascade,
 nome text not null check(char_length(nome) between 1 and 40),
 texto text not null check(char_length(texto) between 1 and 800),
 ia boolean not null default false,
 votante text,
 criado_em timestamptz not null default now(),
 publicar_em timestamptz not null default now());
create index on comentarios(noticia_id);
create table reacoes(
 noticia_id int not null,
 alvo bigint not null, -- 0 = a própria notícia
 votante text not null,
 valor smallint not null check(valor in(-1,1)),
 primary key(noticia_id,alvo,votante));
-- RLS sem políticas: só o servidor (service_role) acessa.
alter table comentarios enable row level security;
alter table reacoes enable row level security;

-- Etapa 2: notícias da IA
create table noticias_ia(
 id bigint generated always as identity (start with 100000) primary key,
 titulo text not null, subtitulo text not null default '', paragrafos jsonb not null,
 imagem text not null, dia date not null, vaga smallint not null,
 removida boolean not null default false,
 unique(dia,vaga));
alter table noticias_ia enable row level security;

-- Runs once for a new Compose volume. The API never receives the bootstrap password.
\getenv role_name NEXUS_USER
\getenv role_password NEXUS_PASSWORD
\getenv db_name NEXUS_DB
CREATE ROLE :"role_name" LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD :'role_password';
CREATE DATABASE :"db_name" OWNER :"role_name";

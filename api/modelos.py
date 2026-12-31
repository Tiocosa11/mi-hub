# 22: TODOS los modelos de la API: las tablas (table=True) y lo que llega o sale (sin table=True).
# Este archivo no importa nada de los otros archivos de la API: todos lo usan a él, él no usa a nadie
from datetime import date
from typing import Literal
from uuid import uuid4

from pydantic import ConfigDict, EmailStr, field_validator
from sqlmodel import Field, Relationship, SQLModel

# ======== Usuarios ========


# 20: un usuario. La contrasena NUNCA se guarda: solo su hash (lección 20.2)
class Usuario(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    correo: str = Field(max_length=120, unique=True, index=True)
    contrasena_hash: str = Field(max_length=200)
    # 24 E4: sube 1 cada vez que cambias tu contraseña o cierras sesión en todos lados.
    # Cada token trae el número que había al entrar: si ya no coincide, ese token no sirve.
    # server_default: las cuentas que ya existen empiezan en 0 (lo pone la migración)
    version_sesion: int = Field(default=0, sa_column_kwargs={"server_default": "0"})
    # 30 E4: a que hora quieres tu recordatorio (en Hermosillo), y que dia se te mando el ultimo
    hora_aviso: int = Field(default=20, sa_column_kwargs={"server_default": "20"})
    avisado_el: date | None = None


# 24 E2: las contraseñas que cualquier atacante prueba primero
CONTRASENAS_COMUNES = {"password", "password1", "contrasena", "contraseña", "qwerty123"}
CONTRASENAS_COMUNES |= {"qwertyuiop", "abc12345", "abcd1234", "iloveyou", "abcdefgh"}


def revisar_contrasena(contrasena: str) -> str:
    # Solo numeros (12345678, una fecha) o de la lista: se adivinan en segundos
    if contrasena.isdigit() or contrasena.lower() in CONTRASENAS_COMUNES:
        raise ValueError("Esa contraseña es muy fácil de adivinar")
    return contrasena


# 20: lo que llega al crear una cuenta
class NuevoUsuario(SQLModel):
    correo: EmailStr = Field(max_length=120)
    contrasena: str = Field(min_length=8, max_length=100)

    # 24 E2: además del largo, que no sea de las fáciles (Si lo es: 422)
    @field_validator("contrasena")
    @classmethod
    def no_tan_facil(cls, valor: str) -> str:
        return revisar_contrasena(valor)


# 20: lo que la API enseña de un usuario (sin el hash)
class UsuarioPublico(SQLModel):
    id: str
    correo: str


# 20 E1: para cambiar la contraseña hay que mandar la actual
class CambioContrasena(SQLModel):
    actual: str
    nueva: str = Field(min_length=8, max_length=100)

    # 24 E2: la nueva tampoco puede ser de las fáciles
    @field_validator("nueva")
    @classmethod
    def no_tan_facil(cls, valor: str) -> str:
        return revisar_contrasena(valor)


# ======== Pendientes ========


# Lo que el Hub manda para crear un pendiente (no es tabla: solo valida)
class NuevoPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str = Field(min_length=1, max_length=120)


# Lo que el Hub manda para cambiar uno: todo es opcional
class CambiosPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str | None = Field(default=None, min_length=1, max_length=120)
    hecho: bool | None = None


# table=True: además de modelo, es una TABLA de la base de datos
class Pendiente(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    texto: str = Field(max_length=120)
    hecho: bool = False
    creado: str = Field(default_factory=lambda: date.today().isoformat())
    # 20: de quién es. foreign_key: tiene que ser el id de un usuario que exista
    usuario_id: str | None = Field(default=None, foreign_key="usuario.id", index=True)


# ======== Gastos ========

# 19: las mismas categorías que en tu Angular (gasto.ts)
Categoria = Literal["comida", "transporte", "casa", "servicios", "salud", "diversion", "otros"]


# Lo que el Hub manda para crear o cambiar un gasto (valida, no es tabla)
class NuevoGasto(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    concepto: str = Field(min_length=1, max_length=60)
    monto: float = Field(gt=0)
    categoria: Categoria
    fecha: date  # llega como "2026-12-07"; si no es una fecha de verdad, 422
    nota: str | None = Field(default=None, max_length=200)  # 19 E2: opcional


class Gasto(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    concepto: str = Field(max_length=60)
    monto: float
    categoria: str = Field(max_length=20)
    fecha: date
    nota: str | None = Field(default=None, max_length=200)
    usuario_id: str | None = Field(default=None, foreign_key="usuario.id", index=True)  # 20


# ======== Hábitos ========
# 21: dos tablas: el hábito, y cada día que lo cumpliste (una fila por día)


class Habito(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    nombre: str = Field(max_length=60)
    creado: date = Field(default_factory=date.today)
    usuario_id: str = Field(foreign_key="usuario.id", index=True)
    # Relationship: "dame sus días" sin escribir otra consulta. cascade_delete: si borras el
    # hábito, se van sus días
    dias: list["HabitoDia"] = Relationship(cascade_delete=True)


class HabitoDia(SQLModel, table=True):
    __tablename__ = "habito_dia"  # si no, SQLModel le pondría "habitodia"
    # La llave primaria son las DOS columnas juntas: un hábito no puede tener el mismo día dos veces
    habito_id: str = Field(foreign_key="habito.id", primary_key=True, ondelete="CASCADE")
    dia: date = Field(primary_key=True)


class NuevoHabito(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=60)


# Lo que ve tu Hub: igual que tu interface Habito de Angular (con la lista de días cumplidos)
class HabitoPublico(SQLModel):
    id: str
    nombre: str
    creado: date
    completados: list[date]


# 21 E4: cuántos días cumpliste cada hábito
class ResumenHabito(SQLModel):
    nombre: str
    dias: int


# 21 E3: los hábitos de antes (de localStorage), con sus días
class HabitoImportado(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=60)
    creado: date
    completados: list[date] = []


# ======== Inventario ========

CategoriaArticulo = Literal["despensa", "limpieza", "oficina", "herramientas", "otros"]


class NuevoArticulo(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=40)
    categoria: CategoriaArticulo
    cantidad: int = Field(ge=0)  # ge: mayor o igual que 0
    minimo: int = Field(ge=0)
    ubicacion: str = Field(default="", max_length=30)


class Articulo(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    nombre: str = Field(max_length=40)
    categoria: str = Field(max_length=20)
    cantidad: int
    minimo: int
    ubicacion: str = Field(default="", max_length=30)
    actualizado: date = Field(default_factory=date.today)
    usuario_id: str = Field(foreign_key="usuario.id", index=True)


class Ajuste(SQLModel):
    cuanto: int  # +1 o -1 desde la lista


# ======== Avisos ========
# 30: un dispositivo que aceptó recibir avisos (tu celular, tu Mac…). Es lo que da el navegador:
# endpoint es la dirección de ese dispositivo, y p256dh y auth, las llaves para cifrarle el aviso
class Suscripcion(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    endpoint: str = Field(max_length=1000, unique=True)
    p256dh: str = Field(max_length=200)
    auth: str = Field(max_length=100)
    usuario_id: str = Field(foreign_key="usuario.id", index=True)


# Así lo manda el navegador: las dos llaves vienen dentro de "keys"
class LlavesSuscripcion(SQLModel):
    p256dh: str = Field(min_length=1, max_length=200)
    auth: str = Field(min_length=1, max_length=100)


class NuevaSuscripcion(SQLModel):
    endpoint: str = Field(max_length=1000)
    keys: LlavesSuscripcion


# 30 E4> lo que llega y sale en /avisos/hora. De 6 de la ma;ana a 10 de la noche
class HoraAviso(SQLModel):
    hora: int = Field(ge=6, le=22)

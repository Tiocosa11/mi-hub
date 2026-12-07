# 18 E3: probamos copiar() con el cliente de prueba, sin internet
from copiar_a_la_nube import copiar
from test_main import cliente #noqa: F401 (la fixture: pytest la encuentra por su nombre)



def test_copiar_sube_y_cuenta_los_repetidos(cliente): # noqa: F811
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})

    resultado = copiar(["Comprar pan", "pagar la luz", "Barrer"], cliente)

    assert resultado == {"subidos": 2, "repetidos": 1}
    textos = [p["texto"] for p in cliente.get("/pendientes").json()]
    assert textos == ["Barrer", "Comprar pan", "Pagar la luz"]
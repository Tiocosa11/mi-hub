# 18 E3: probamos copiar() con el cliente de prueba, sin internet
from copiar_a_la_nube import copiar



def test_copiar_sube_y_cuenta_los_repetidos(cliente):
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})

    resultado = copiar(["Comprar pan", "pagar la luz", "Barrer"], cliente)

    assert resultado == {"subidos": 2, "repetidos": 1}
    textos = [p["texto"] for p in cliente.get("/pendientes").json()]
    assert textos == ["Barrer", "Comprar pan", "Pagar la luz"]
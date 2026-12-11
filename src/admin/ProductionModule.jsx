import { useState } from "react";

const PROD_STEPS = [
  "Aprovação da arte",
  "Compra de matéria-prima",
  "Personalização",
  "Conferência de qualidade",
  "Pronto para entrega/retirada",
  "Entregue",
];

export default function ProductionModule({ orders = [], onSaveOrders }) {
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [newOrder, setNewOrder] = useState({
    clientName: "",
    product: "Camisetas",
    quantity: 20,
    sizesBreakdown: "P:4, M:6, G:6, GG:4",
    technique: "Silk Screen",
    total: "",
    shirtCost: "",
    printCost: "",
    shippingCost: "",
    dueDate: "",
    paymentStatus: "Sinal Pago",
    deliveryType: "Retirada",
  });

  const handleAddOrder = (e) => {
    e.preventDefault();
    if (!newOrder.clientName.trim()) return;
    const now = new Date().toISOString();
    const order = {
      id: `PED-${Date.now().toString().slice(-6)}`,
      ...newOrder,
      quantity: Number(newOrder.quantity || 20),
      total: Number(newOrder.total || 0),
      shirtCost: Number(newOrder.shirtCost || 0),
      printCost: Number(newOrder.printCost || 0),
      shippingCost: Number(newOrder.shippingCost || 0),
      commissionCost: 0,
      artApproved: false,
      stage: "Aprovação da arte",
      createdAt: now,
      history: [{ date: now, text: "Pedido criado manualmente na produção." }],
    };
    onSaveOrders([order, ...orders]);
    setNewOrder({ ...newOrder, clientName: "", total: "", shirtCost: "", printCost: "", shippingCost: "" });
  };

  const updateOrder = (id, patch, logText) => {
    const now = new Date().toISOString();
    onSaveOrders(
      orders.map((o) =>
        o.id === id
          ? {
              ...o,
              ...patch,
              history: [{ date: now, text: logText }, ...(o.history || [])],
            }
          : o
      )
    );
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  return (
    <div>
      <div className="admin-card">
        <h2>Gestão de Produção & Pedidos</h2>
        <form onSubmit={handleAddOrder}>
          <div className="admin-form-grid">
            <div className="admin-field"><label>Cliente *</label><input className="admin-input" value={newOrder.clientName} onChange={(e) => setNewOrder({ ...newOrder, clientName: e.target.value })} required /></div>
            <div className="admin-field"><label>Produto</label><input className="admin-input" value={newOrder.product} onChange={(e) => setNewOrder({ ...newOrder, product: e.target.value })} /></div>
            <div className="admin-field"><label>Qtd. Total</label><input type="number" min="1" className="admin-input" value={newOrder.quantity} onChange={(e) => setNewOrder({ ...newOrder, quantity: e.target.value })} /></div>
            <div className="admin-field"><label>Tamanhos / Qtd por tamanho</label><input className="admin-input" value={newOrder.sizesBreakdown} onChange={(e) => setNewOrder({ ...newOrder, sizesBreakdown: e.target.value })} /></div>
            <div className="admin-field"><label>Valor Total (R$)</label><input type="number" step="0.01" className="admin-input" value={newOrder.total} onChange={(e) => setNewOrder({ ...newOrder, total: e.target.value })} /></div>
            <div className="admin-field"><label>Custo Camisetas (R$)</label><input type="number" step="0.01" className="admin-input" value={newOrder.shirtCost} onChange={(e) => setNewOrder({ ...newOrder, shirtCost: e.target.value })} /></div>
            <div className="admin-field"><label>Custo Estampa (R$)</label><input type="number" step="0.01" className="admin-input" value={newOrder.printCost} onChange={(e) => setNewOrder({ ...newOrder, printCost: e.target.value })} /></div>
            <div className="admin-field"><label>Prazo de Entrega</label><input type="date" className="admin-input" value={newOrder.dueDate} onChange={(e) => setNewOrder({ ...newOrder, dueDate: e.target.value })} /></div>
            <div className="admin-field">
              <label>Entrega / Retirada</label>
              <select className="admin-select" value={newOrder.deliveryType} onChange={(e) => setNewOrder({ ...newOrder, deliveryType: e.target.value })}>
                <option value="Retirada">Retirada na Estamify</option>
                <option value="Entrega Local">Entrega Mogi/Região</option>
                <option value="Correios / Transportadora">Correios / Transportadora</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn-gold">Cadastrar Pedido</button>
        </form>
      </div>

      <div className="admin-card">
        <h3>Pedidos em Andamento ({orders.length})</h3>
        {orders.length === 0 ? (
          <p style={{ color: "#a6a097", fontSize: "0.86rem" }}>Nenhum pedido na fila de produção.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente / Peças</th>
                  <th>Arte</th>
                  <th>Etapa de Produção</th>
                  <th>Pagamento</th>
                  <th>Prazo / Entrega</th>
                  <th>Histórico</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.id}</strong></td>
                    <td>
                      <strong>{o.clientName}</strong><br />
                      <small style={{ color: "#a6a097" }}>{o.product} ({o.quantity} pçs) • {o.sizesBreakdown}</small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={o.artApproved ? "btn-gold" : "btn-outline"}
                        style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        onClick={() =>
                          updateOrder(
                            o.id,
                            { artApproved: !o.artApproved },
                            !o.artApproved ? "Arte aprovada pelo cliente" : "Aprovação da arte revertida"
                          )
                        }
                      >
                        {o.artApproved ? "Aprovada" : "Pendente"}
                      </button>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        style={{ padding: "5px 8px", fontSize: "0.8rem" }}
                        value={o.stage || "Aprovação da arte"}
                        onChange={(e) => updateOrder(o.id, { stage: e.target.value }, `Etapa alterada para: ${e.target.value}`)}
                      >
                        {PROD_STEPS.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        style={{ padding: "5px 8px", fontSize: "0.8rem" }}
                        value={o.paymentStatus || "Pendente"}
                        onChange={(e) => updateOrder(o.id, { paymentStatus: e.target.value }, `Pagamento alterado para: ${e.target.value}`)}
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Sinal Pago">Sinal Pago</option>
                        <option value="Quitado">Quitado</option>
                      </select>
                    </td>
                    <td>
                      <small>{o.dueDate || "Sem prazo"}</small><br />
                      <span className="pill">{o.deliveryType || "Retirada"}</span>
                    </td>
                    <td>
                      <button type="button" className="btn-outline" style={{ padding: "4px 8px", fontSize: "0.75rem", marginRight: 6 }} onClick={() => setSelectedOrderId(o.id)}>
                        Ver ({(o.history || []).length})
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                        onClick={() => {
                          if (window.confirm(`Excluir pedido ${o.id}?`)) {
                            onSaveOrders(orders.filter((x) => x.id !== o.id));
                          }
                        }}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <div className="admin-card" style={{ borderColor: "#d2b18d" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3>Histórico de Alterações — {selectedOrder.id} ({selectedOrder.clientName})</h3>
            <button type="button" className="btn-outline" onClick={() => setSelectedOrderId(null)}>Fechar</button>
          </div>
          <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: "0.85rem", color: "#d8d2c9" }}>
            {(selectedOrder.history || []).map((h, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                <strong>{new Date(h.date).toLocaleString("pt-BR")}:</strong> {h.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  async function loadShipment(shipmentId) {
    if (!window.DeliveryApp.data?.loadShipment) {
      throw new Error("shipment service is not available.");
    }

    return window.DeliveryApp.data.loadShipment(shipmentId);
  }

  window.DeliveryApp.loadShipment = loadShipment;
  window.DeliveryApp.ready = false;
})();

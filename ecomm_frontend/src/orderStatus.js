// Order statuses sent by the backend, with the Bootstrap badge color and label for each.
export const ORDER_STATUS = {
    PENDING: { bg: "warning", label: "Awaiting payment" },
    PAID: { bg: "info", label: "Paid" },
    SHIPPED: { bg: "success", label: "Shipped" },
    CANCELLED: { bg: "secondary", label: "Cancelled" },
};

export function statusBadge(status) {
    return ORDER_STATUS[status] || { bg: "secondary", label: status };
}

// number of items in an order: 2 x phone + 1 x laptop = 3
export function itemCount(order) {
    return (order.items || []).reduce((sum, item) => sum + item.quantity, 0);
}

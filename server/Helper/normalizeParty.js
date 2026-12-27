const hasAddress = (addr = {}) =>
    Boolean(
        addr.street1 ||
            addr.street2 ||
            addr.city ||
            addr.state ||
            addr.pincode ||
            addr.text
    );

const cleanAddress = (addr = {}) => ({
    ...(addr._id ? { _id: addr._id } : {}),
    name: addr.name || "",
    street1: addr.street1 || addr.text || "",
    street2: addr.street2 || "",
    city: addr.city || "",
    state: addr.state || "",
    pincode: addr.pincode || undefined,
    country: addr.country || "India",
    text: addr.text || "",
});

const uniqueAddresses = (list = []) => {
    const seen = new Set();
    return list.filter((addr) => {
        const key = addr._id
            ? `id:${String(addr._id)}`
            : [
                  addr.street1,
                  addr.street2,
                  addr.city,
                  addr.state,
                  addr.pincode,
                  addr.text,
              ]
                  .join("|")
                  .toLowerCase();
        if (!hasAddress(addr) || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

export const normalizePartyValues = (values = {}) => {
    const billingAddresses = uniqueAddresses(
        (values.billingAddresses || []).map(cleanAddress)
    );
    if (!billingAddresses.length && hasAddress(values.billingAddress)) {
        billingAddresses.push(cleanAddress(values.billingAddress));
    }

    const shippingAddresses = uniqueAddresses(
        (values.shippingAddresses || []).map(cleanAddress)
    );
    if (!shippingAddresses.length && hasAddress(values.shippingAddress)) {
        shippingAddresses.push(cleanAddress(values.shippingAddress));
    }

    values.billingAddresses = billingAddresses;
    values.shippingAddresses = shippingAddresses;
    values.billingAddress = billingAddresses[0] || cleanAddress(values.billingAddress);
    values.shippingAddress =
        shippingAddresses[0] || cleanAddress(values.shippingAddress);
    if (!values.gstType) values.gstType = "Unregistered/Consumer";
    if (!values.state && values.billingAddress?.state) {
        values.state = values.billingAddress.state;
    }
    return values;
};

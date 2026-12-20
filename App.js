
import React, { useEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  Image
} from "react-native";

import { PRODUCTS } from "./src/products";

import {
  saveOrder,
  cancelOrder,
  saveServiceRequest,
  listenToOrders
} from "./src/firebase";

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN");

export default function App() {
  const [role, setRole] = useState("Customer");
  const [tab, setTab] = useState("Shop");
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const placingOrderRef = useRef(false);
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [serviceName, setServiceName] = useState("");
  const [servicePhone, setServicePhone] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [serviceIssue, setServiceIssue] = useState("");
  const [isSubmittingService, setIsSubmittingService] = useState(false);

  // Load Firebase orders automatically
  useEffect(() => {
    let unsubscribe;
    let active = true;

    listenToOrders(
      (firebaseOrders) => {
        if (active) {
          setOrders(firebaseOrders);
        }
      },
      (error) => {
        console.log("Load orders error:", error);
      }
    )
      .then((stop) => {
        if (active) {
          unsubscribe = stop;
        } else {
          stop();
        }
      })
      .catch((error) => {
        console.log("Order listener error:", error);
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const priceOf = (product) =>
    role === "Dealer" ? product.dealerPrice : product.price;

  const total = cart.reduce(
    (sum, item) => sum + priceOf(item.product) * item.quantity,
    0
  );

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const filteredProducts = PRODUCTS.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  function addToCart(product) {
    setCart((old) => {
      const found = old.find((x) => x.product.id === product.id);

      if (found) {
        return old.map((x) =>
          x.product.id === product.id
            ? { ...x, quantity: x.quantity + 1 }
            : x
        );
      }

      return [...old, { product, quantity: 1 }];
    });

    Alert.alert("Added to cart", product.name + " added successfully.");
  }

  function changeQuantity(id, amount) {
    setCart((old) =>
      old
        .map((item) =>
          item.product.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  async function placeOrder() {
    if (placingOrderRef.current) return;

    if (cart.length === 0) {
      Alert.alert("Cart empty", "Please add a product first.");
      return;
    }

    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert("Missing details", "Please fill all delivery details.");
      return;
    }

    if (phone.trim().length < 10) {
      Alert.alert("Invalid phone", "Please enter a valid phone number.");
      return;
    }

    placingOrderRef.current = true;
    setIsPlacingOrder(true);

    const order = {
      orderId: "ORD-" + Date.now(),
      customerName: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      role,
      items: cart.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        price: priceOf(item.product)
      })),
      total,
      status: "Pending"
    };

    try {
      await saveOrder(order);

      setCart([]);
      setName("");
      setPhone("");
      setAddress("");
      setTab("Orders");

      Alert.alert(
        "Order placed!",
        "Your order was saved to Firebase.\nOrder ID: " + order.orderId
      );
    } catch (error) {
      console.log("Firebase order error:", error);

      Alert.alert(
        "Firebase save failed",
        "Order could not be saved online.\n" +
          (error?.message || "Please check your internet and Firebase settings.")
      );
    } finally {
      placingOrderRef.current = false;
      setIsPlacingOrder(false);
    }
  }

  function confirmCancelOrder(order) {
    if (!order.firebaseId) {
      Alert.alert("Cannot cancel", "This order has no Firebase ID.");
      return;
    }

    Alert.alert(
      "Cancel order?",
      "Are you sure you want to cancel " + order.orderId + "?",
      [
        { text: "Keep order", style: "cancel" },
        {
          text: "Yes, cancel",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelOrder(order.firebaseId);

              setOrders((old) =>
                old.map((item) =>
                  item.firebaseId === order.firebaseId
                    ? { ...item, status: "Cancelled" }
                    : item
                )
              );

              Alert.alert("Order cancelled", "Your order has been cancelled.");
            } catch (error) {
              console.log("Cancel order error:", error);

              Alert.alert(
                "Cancellation failed",
                error?.message || "Please try again."
              );
            }
          }
        }
      ]
    );
  }

  async function submitServiceRequest() {
    if (isSubmittingService) return;

    if (
      !serviceName.trim() ||
      !servicePhone.trim() ||
      !serviceAddress.trim() ||
      !serviceIssue.trim()
    ) {
      Alert.alert("Missing details", "Please fill all service details.");
      return;
    }

    if (servicePhone.trim().length < 10) {
      Alert.alert("Invalid phone", "Please enter a valid phone number.");
      return;
    }

    setIsSubmittingService(true);

    const request = {
      customerName: serviceName.trim(),
      phone: servicePhone.trim(),
      address: serviceAddress.trim(),
      issue: serviceIssue.trim()
    };

    try {
      await saveServiceRequest(request);

      setServiceName("");
      setServicePhone("");
      setServiceAddress("");
      setServiceIssue("");

      Alert.alert(
        "Request submitted!",
        "Your service request was saved successfully."
      );
    } catch (error) {
      console.log("Service request error:", error);

      Alert.alert(
        "Submission failed",
        error?.message || "Could not save your request. Please try again."
      );
    } finally {
      setIsSubmittingService(false);
    }
  }

  function switchRole() {
    const nextRole = role === "Customer" ? "Dealer" : "Customer";
    setRole(nextRole);
    Alert.alert("Role changed", "You are now viewing as " + nextRole);
  }

  function tabButton(label, selected, onPress) {
    return (
      <TouchableOpacity
        style={[styles.navButton, selected && styles.activeNav]}
        onPress={onPress}
      >
        <Text style={[styles.navText, selected && styles.activeNavText]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  }

  function renderShop() {
    return (
      <>
        <TextInput
          style={styles.input}
          placeholder="Search products..."
          value={search}
          onChangeText={setSearch}
        />

        <Text style={styles.sectionTitle}>
          Products ({filteredProducts.length})
        </Text>

        {filteredProducts.map((product) => (
          <View key={product.id} style={styles.productCard}>
            {product.image ? (
              <Image
                source={{ uri: product.image }}
                style={styles.productImage}
                resizeMode="contain"
              />
            ) : null}

            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.muted}>{product.category}</Text>
              <Text style={styles.price}>{money(priceOf(product))}</Text>

              {role === "Dealer" && (
                <Text style={styles.dealerLabel}>Dealer price</Text>
              )}

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => addToCart(product)}
              >
                <Text style={styles.buttonText}>Add to Cart</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </>
    );
  }

  function renderCart() {
    return (
      <>
        <Text style={styles.sectionTitle}>Your cart ({cartCount})</Text>

        {cart.length === 0 ? (
          <Text style={styles.emptyText}>Your cart is empty.</Text>
        ) : (
          cart.map((item) => (
            <View key={item.product.id} style={styles.cartCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>
                  {item.product.name}
                </Text>

                <Text style={styles.muted}>
                  {money(priceOf(item.product))} each
                </Text>

                <Text style={styles.price}>
                  {money(priceOf(item.product) * item.quantity)}
                </Text>
              </View>

              <View style={styles.quantityRow}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => changeQuantity(item.product.id, -1)}
                >
                  <Text style={styles.quantityText}>−</Text>
                </TouchableOpacity>

                <Text style={styles.quantityText}>{item.quantity}</Text>

                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => changeQuantity(item.product.id, 1)}
                >
                  <Text style={styles.quantityText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <View style={styles.totalCard}>
          <Text style={styles.totalText}>Total: {money(total)}</Text>
        </View>

        <Text style={styles.sectionTitle}>Delivery details</Text>

        <TextInput
          style={styles.input}
          placeholder="Full name"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.input}
          placeholder="Phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <TextInput
          style={[styles.input, styles.addressInput]}
          placeholder="Delivery address"
          value={address}
          onChangeText={setAddress}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.primaryButton,
            styles.checkoutButton,
            (cart.length === 0 || isPlacingOrder) && styles.disabledButton
          ]}
          onPress={placeOrder}
          disabled={cart.length === 0 || isPlacingOrder}
        >
          <Text style={styles.buttonText}>
            {isPlacingOrder ? "Placing order..." : "Place demo order"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.note}>
          Demo checkout only. Real payments require a payment gateway.
        </Text>
      </>
    );
  }

  function renderOrders() {
    return (
      <>
        <Text style={styles.sectionTitle}>Order history</Text>

        {orders.length === 0 ? (
          <Text style={styles.emptyText}>
            No orders found for this account yet.
          </Text>
        ) : (
          orders.map((order) => (
            <View key={order.orderId} style={styles.orderCard}>
              <Text style={styles.productName}>{order.orderId}</Text>
              <Text>{order.customerName}</Text>

              <Text style={styles.muted}>
                {(order.items || []).length} item(s) · {money(order.total)}
              </Text>

              <Text style={styles.status}>{order.status}</Text>

              {order.status === "Pending" && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => confirmCancelOrder(order)}
                >
                  <Text style={styles.cancelButtonText}>Cancel order</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </>
    );
  }

  function renderService() {
    return (
      <>
        <Text style={styles.sectionTitle}>Book a service</Text>

        <TextInput
          style={styles.input}
          placeholder="Full name"
          value={serviceName}
          onChangeText={setServiceName}
        />

        <TextInput
          style={styles.input}
          placeholder="Phone number"
          value={servicePhone}
          onChangeText={setServicePhone}
          keyboardType="phone-pad"
        />

        <TextInput
          style={styles.input}
          placeholder="Address"
          value={serviceAddress}
          onChangeText={setServiceAddress}
          multiline
        />

        <TextInput
          style={[styles.input, styles.addressInput]}
          placeholder="Describe your issue"
          value={serviceIssue}
          onChangeText={setServiceIssue}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.primaryButton,
            isSubmittingService && styles.disabledButton
          ]}
          onPress={submitServiceRequest}
          disabled={isSubmittingService}
        >
          <Text style={styles.buttonText}>
            {isSubmittingService
              ? "Submitting request..."
              : "Submit service request"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.note}>
          Service requests are saved online to Firebase.
        </Text>
      </>
    );
  }

  function renderProfile() {
    return (
      <>
        <Text style={styles.sectionTitle}>My Profile</Text>

        <View style={styles.orderCard}>
          <Text style={styles.productName}>AquaPure User</Text>
          <Text style={styles.muted}>Current role: {role}</Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={switchRole}
          >
            <Text style={styles.buttonText}>
              Switch to {role === "Customer" ? "Dealer" : "Customer"}
            </Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F3F8FC"
      />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>AquaPure</Text>
          <Text style={styles.tagline}>Pure water. Better living.</Text>
        </View>

        <TouchableOpacity
          style={styles.roleButton}
          onPress={switchRole}
        >
          <Text style={styles.roleText}>{role}⌄</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.navigation}>
        {tabButton("Shop", tab === "Shop", () => setTab("Shop"))}

        {tabButton(
          "Cart (" + cartCount + ")",
          tab === "Cart",
          () => setTab("Cart")
        )}

        {tabButton("Orders", tab === "Orders", () => setTab("Orders"))}
        {tabButton("Service", tab === "Service", () => setTab("Service"))}
        {tabButton("Profile", tab === "Profile", () => setTab("Profile"))}
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        {tab === "Shop" && renderShop()}
        {tab === "Cart" && renderCart()}
        {tab === "Orders" && renderOrders()}
        {tab === "Service" && renderService()}
        {tab === "Profile" && renderProfile()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F8FC"
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF"
  },
  logo: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#0877B9"
  },
  tagline: {
    fontSize: 12,
    color: "#657786",
    marginTop: 3
  },
  roleButton: {
    backgroundColor: "#E4F2FC",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 18
  },
  roleText: {
    color: "#0877B9",
    fontWeight: "600"
  },
  navigation: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#E5EDF3"
  },
  navButton: {
    flex: 1,
    paddingVertical: 13,
    alignItems: "center"
  },
  activeNav: {
    borderBottomWidth: 3,
    borderBottomColor: "#0877B9"
  },
  navText: {
    fontSize: 10,
    color: "#657786"
  },
  activeNavText: {
    color: "#0877B9",
    fontWeight: "bold"
  },
  content: {
    flex: 1
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 35
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#183B56",
    marginTop: 10,
    marginBottom: 15
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE6EF",
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
    fontSize: 14,
    color: "#183B56"
  },
  addressInput: {
    minHeight: 85,
    textAlignVertical: "top"
  },
  productCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    padding: 13,
    marginBottom: 13,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    elevation: 2
  },
  productImage: {
    width: 90,
    height: 105,
    backgroundColor: "#F5F8FA",
    borderRadius: 8
  },
  productName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#183B56",
    marginBottom: 5
  },
  muted: {
    color: "#718096",
    fontSize: 12,
    marginBottom: 5
  },
  price: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#0877B9",
    marginVertical: 5
  },
  dealerLabel: {
    color: "#16845B",
    fontSize: 11,
    marginBottom: 5
  },
  primaryButton: {
    backgroundColor: "#0877B9",
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 9,
    alignItems: "center",
    marginTop: 7
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13
  },
  cartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center"
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  quantityButton: {
    width: 32,
    height: 32,
    backgroundColor: "#E4F2FC",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0877B9"
  },
  totalCard: {
    backgroundColor: "#E4F2FC",
    padding: 16,
    borderRadius: 10,
    marginVertical: 12
  },
  totalText: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#0877B9",
    textAlign: "right"
  },
  checkoutButton: {
    paddingVertical: 15,
    marginTop: 10
  },
  disabledButton: {
    opacity: 0.45
  },
  note: {
    fontSize: 11,
    color: "#718096",
    textAlign: "center",
    marginTop: 12
  },
  emptyText: {
    color: "#718096",
    paddingVertical: 20,
    textAlign: "center"
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12
  },
  status: {
    color: "#16845B",
    fontWeight: "bold",
    marginTop: 8
  },
  cancelButton: {
    backgroundColor: "#FDECEC",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10
  },
  cancelButtonText: {
    color: "#C62828",
    fontWeight: "bold",
    fontSize: 13
  }
});

import React, { useMemo, useState } from "react";
import {
    Button,
    Form,
    Input,
    InputNumber,
    Select,
    Switch,
    Tabs,
    Upload,
} from "antd";
import { CameraOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { useParams } from "react-router-dom";
import CustomModel from "components/CustomProductSelect";
import { getFormLayoutSettings } from "Helper/formLayoutConfig";

const TAX_OPTIONS = [
    { label: "None", value: 0 },
    { label: "GST @ 5%", value: 5 },
    { label: "GST @ 12%", value: 12 },
    { label: "GST @ 18%", value: 18 },
    { label: "GST @ 28%", value: 28 },
];

const CATEGORY_OPTIONS = [
    { label: "Product", value: "product" },
    { label: "Machine", value: "machine" },
    { label: "Hardware/Accessories", value: "hardware_accessoreis" },
    { label: "Raw Material", value: "raw_material" },
    { label: "Service", value: "service" },
];

const ProductForm = ({ form }) => {
    const { tenantId } = useParams();
    const unitOptions = getFormLayoutSettings(tenantId).unitOptions;
    const itemType = Form.useWatch("itemType", form) || "product";
    const image = Form.useWatch("image", form);
    const isService = itemType === "service";
    const showBom = !isService;
    const [activeTab, setActiveTab] = useState("pricing");

    const generatedCode = useMemo(
        () => String(Date.now()).slice(-10),
        []
    );

    const handleImage = (file) => {
        form.setFieldsValue({ image: file });
        return false;
    };

    return (
        <div className="item-form">
            <div className="item-form__type">
                <span className={!isService ? "is-active" : ""}>Product</span>
                <Switch
                    checked={isService}
                    onChange={(checked) => {
                        const nextType = checked ? "service" : "product";
                        form.setFieldsValue({
                            itemType: nextType,
                            category: checked ? "service" : form.getFieldValue("category") || "product",
                        });
                    }}
                />
                <span className={isService ? "is-active" : ""}>Service</span>
            </div>

            <Form.Item name="itemType" hidden initialValue="product">
                <Input />
            </Form.Item>
            <Form.Item name="transactionType" hidden initialValue="both">
                <Input />
            </Form.Item>

            <div className="item-form__top">
                <Form.Item
                    name="name"
                    rules={[{ required: true, message: "Please input the item name" }]}
                >
                    <Input placeholder="Item Name *" />
                </Form.Item>
                <Form.Item name="hsnCode">
                    <Input placeholder="Item HSN" />
                </Form.Item>
                <Form.Item name="unit">
                    <Select
                        allowClear
                        placeholder="Select Unit"
                        options={unitOptions.map((unit) => ({
                            label: unit,
                            value: unit,
                        }))}
                    />
                </Form.Item>
                <Form.Item name="image" hidden>
                    <Input />
                </Form.Item>
                <Upload
                    accept="image/*"
                    showUploadList={false}
                    beforeUpload={handleImage}
                >
                    <button type="button" className="item-form__image-btn">
                        <CameraOutlined />
                        {image ? "Change Item Image" : "Add Item Image"}
                    </button>
                </Upload>
            </div>

            <div className="item-form__meta">
                <Form.Item name="category" initialValue="product">
                    <Select
                        placeholder="Category"
                        options={CATEGORY_OPTIONS}
                        onChange={(value) => {
                            form.setFieldsValue({
                                category: value,
                                itemType: value === "service" ? "service" : value === "machine" ? "machine" : "product",
                            });
                        }}
                    />
                </Form.Item>
                <Form.Item name="code" initialValue={generatedCode}>
                    <Input placeholder="Item Code" />
                </Form.Item>
            </div>

            <Tabs
                activeKey={activeTab}
                onChange={setActiveTab}
                className="item-form__tabs"
                items={[
                    {
                        key: "pricing",
                        label: "Pricing",
                        children: (
                            <div className="item-form__pricing">
                                <div className="item-form__card">
                                    <h4>Sale Price</h4>
                                    <div className="item-form__row">
                                        <Form.Item name="rate">
                                            <InputNumber
                                                placeholder="Sale Price"
                                                min={0}
                                                controls={false}
                                                style={{ width: "100%" }}
                                            />
                                        </Form.Item>
                                        <Form.Item name="salePriceTaxType" initialValue="without_tax">
                                            <Select
                                                options={[
                                                    { label: "Without Tax", value: "without_tax" },
                                                    { label: "With Tax", value: "with_tax" },
                                                ]}
                                            />
                                        </Form.Item>
                                    </div>
                                    <div className="item-form__row">
                                        <Form.Item name="discountOnSale">
                                            <InputNumber
                                                placeholder="Disc. On Sale Price"
                                                min={0}
                                                controls={false}
                                                style={{ width: "100%" }}
                                            />
                                        </Form.Item>
                                        <Form.Item name="discountType" initialValue="percentage">
                                            <Select
                                                options={[
                                                    { label: "Percentage", value: "percentage" },
                                                    { label: "Amount", value: "amount" },
                                                ]}
                                            />
                                        </Form.Item>
                                    </div>
                                </div>

                                <div className="item-form__split">
                                    <div className="item-form__card">
                                        <h4>Purchase Price</h4>
                                        <div className="item-form__row">
                                            <Form.Item name="purchaseRate">
                                                <InputNumber
                                                    placeholder="Purchase Price"
                                                    min={0}
                                                    controls={false}
                                                    style={{ width: "100%" }}
                                                />
                                            </Form.Item>
                                            <Form.Item
                                                name="purchasePriceTaxType"
                                                initialValue="without_tax"
                                            >
                                                <Select
                                                    options={[
                                                        { label: "Without Tax", value: "without_tax" },
                                                        { label: "With Tax", value: "with_tax" },
                                                    ]}
                                                />
                                            </Form.Item>
                                        </div>
                                    </div>
                                    <div className="item-form__card">
                                        <h4>Taxes</h4>
                                        <Form.Item name="gstPercent" initialValue={0}>
                                            <Select options={TAX_OPTIONS} placeholder="Tax Rate" />
                                        </Form.Item>
                                    </div>
                                </div>
                            </div>
                        ),
                    },
                    {
                        key: "stock",
                        label: "Stock",
                        disabled: isService,
                        children: (
                            <div className="item-form__card">
                                <h4>Stock</h4>
                                <p className="item-form__hint">
                                    Opening stock is saved now. Full inventory tracking can use these values later.
                                </p>
                                <div className="item-form__row">
                                    <Form.Item name="openingStock" label="Opening Quantity" initialValue={0}>
                                        <InputNumber min={0} controls={false} style={{ width: "100%" }} />
                                    </Form.Item>
                                    <Form.Item name="minStock" label="Minimum Stock" initialValue={0}>
                                        <InputNumber min={0} controls={false} style={{ width: "100%" }} />
                                    </Form.Item>
                                </div>
                                <Form.Item name="stockLocation" label="Stock Location">
                                    <Input placeholder="Warehouse / rack" />
                                </Form.Item>
                            </div>
                        ),
                    },
                    ...(showBom
                        ? [
                              {
                                  key: "bom",
                                  label: "BOM",
                                  children: (
                                      <div className="item-form__card">
                                          <h4>Bill of Material</h4>
                                          <p className="item-form__hint">
                                              A machine or product can have multiple labeled components.
                                          </p>
                                          <Form.List name="components">
                                              {(fields, { add, remove }) => (
                                                  <>
                                                      {fields.map(({ key, name, ...restField }) => (
                                                          <div className="item-form__bom-row" key={key}>
                                                              <Form.Item
                                                                  {...restField}
                                                                  name={[name, "label"]}
                                                              >
                                                                  <Input placeholder="Label" />
                                                              </Form.Item>
                                                              <Form.Item
                                                                  {...restField}
                                                                  name={[name, "product"]}
                                                                  rules={[
                                                                      {
                                                                          required: true,
                                                                          message: "Select a component",
                                                                      },
                                                                  ]}
                                                              >
                                                                  <CustomModel
                                                                      width="100%"
                                                                      entity="products"
                                                                      fieldName="name"
                                                                      entityName="Product Name"
                                                                      updateInForm={(value) => {
                                                                          const components =
                                                                              form.getFieldValue("components") || [];
                                                                          components[name] = {
                                                                              ...(components[name] || {}),
                                                                              product:
                                                                                  value?.details?._id ||
                                                                                  value?.value ||
                                                                                  value,
                                                                          };
                                                                          form.setFieldsValue({ components });
                                                                      }}
                                                                      preFillValue={
                                                                          form.getFieldValue("components")?.[name]
                                                                              ?.product?.name
                                                                      }
                                                                  />
                                                              </Form.Item>
                                                              <Form.Item
                                                                  {...restField}
                                                                  name={[name, "qty"]}
                                                                  rules={[
                                                                      {
                                                                          required: true,
                                                                          message: "Enter qty",
                                                                      },
                                                                  ]}
                                                              >
                                                                  <InputNumber
                                                                      placeholder="Qty"
                                                                      min={0.01}
                                                                      controls={false}
                                                                      style={{ width: "100%" }}
                                                                  />
                                                              </Form.Item>
                                                              <Button
                                                                  type="link"
                                                                  onClick={() => remove(name)}
                                                              >
                                                                  <DeleteOutlined />
                                                              </Button>
                                                          </div>
                                                      ))}
                                                      <Button
                                                          type="link"
                                                          icon={<PlusOutlined />}
                                                          onClick={() => add({ qty: 1 })}
                                                      >
                                                          Add Component
                                                      </Button>
                                                  </>
                                              )}
                                          </Form.List>
                                      </div>
                                  ),
                              },
                          ]
                        : []),
                ]}
            />
        </div>
    );
};

export default ProductForm;

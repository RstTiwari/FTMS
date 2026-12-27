import React, { useState } from "react";
import { Image, Spin, Upload } from "antd";
import { InboxOutlined } from "@ant-design/icons";
import NotificationHandler from "EventHandler/NotificationHandler";
import { useAuth } from "state/AuthProvider";
import "./ItemImageUpload.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ItemImageUpload = ({ value, onChange, readOnly = false }) => {
    const { appApiCall } = useAuth();
    const [uploading, setUploading] = useState(false);

    const uploadImage = async (file) => {
        if (!file.type?.startsWith("image/")) {
            NotificationHandler.error("Please select an image file.");
            return Upload.LIST_IGNORE;
        }
        if (file.size > MAX_IMAGE_SIZE) {
            NotificationHandler.error("Image must be 5 MB or smaller.");
            return Upload.LIST_IGNORE;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const response = await appApiCall("post", "upload", formData, {});
            if (!response?.success || !response.result) {
                throw new Error(response?.message || "Image upload failed.");
            }
            onChange?.(response.result);
        } catch (error) {
            NotificationHandler.error(error.message || "Image upload failed.");
        } finally {
            setUploading(false);
        }
        return false;
    };

    if (readOnly && value) {
        return (
            <div className="item-image-upload__preview">
                <Image
                    alt="Selected product"
                    height={40}
                    preview
                    src={value}
                    width={40}
                    style={{ objectFit: "cover" }}
                />
            </div>
        );
    }

    return (
        <Upload.Dragger
            className="item-image-upload"
            accept="image/*"
            beforeUpload={uploadImage}
            disabled={uploading}
            maxCount={1}
            multiple={false}
            showUploadList={false}
        >
            <div className="item-image-upload__content">
                {uploading ? (
                    <Spin size="small" />
                ) : value ? (
                    <img
                        alt="Uploaded item"
                        className="item-image-upload__thumbnail"
                        src={value}
                    />
                ) : (
                    <InboxOutlined />
                )}
                <span>{value ? "Replace image" : "Upload image"}</span>
            </div>
        </Upload.Dragger>
    );
};

export default ItemImageUpload;

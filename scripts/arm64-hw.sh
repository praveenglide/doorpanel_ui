type=$(/tmp/hwid-decode | jq -r '.parsed.type')
if [ "$type" != "xap2-ti" ]; then
    echo "Detected device type '$type' is not supported by this update package"
    exit 1
fi
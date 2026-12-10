#!/bin/sh

get_hw_variant () {
    [ -z "$HW_VARIANT" ] || return
    case $(cat /sys/class/input/event0/device/name 2>/dev/null) in
        'ssd62xx')
            HW_VARIANT="ti1"
            ;;
        'EP0570M09')
            HW_VARIANT="gw1"
            ;;
        'ILITEK ILITEK-TP')
            HW_VARIANT="ti3"
            ;;
        *)
            HW_VARIANT="---"
            ;;
    esac

    
    # if HW_VARIANT is still "---", try to read from a file
    if [ "$HW_VARIANT" = "---" ]; then
        if magctl --version >/dev/null 2>&1; then
            HW_VARIANT="Portal"
        else
            HW_VARIANT="---"
        fi
    fi
}

get_hw_variant
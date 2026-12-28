from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Customer, CustomerAddress
from ..schemas import AddressPayload
from ..security import get_current_customer

router = APIRouter(prefix="/api/addresses", tags=["Addresses"])


def _serialize_addr(a: CustomerAddress) -> dict:
    return {
        "id": a.id,
        "label": a.label,
        "full_name": a.full_name,
        "mobile": a.mobile,
        "email": a.email,
        "apartment": a.apartment,
        "street": a.street,
        "landmark": a.landmark or "",
        "city": a.city,
        "state": a.state,
        "pincode": a.pincode,
        "is_default": a.is_default,
    }


@router.get("")
def list_addresses(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.customer_id == customer.id)
        .order_by(CustomerAddress.is_default.desc(), CustomerAddress.updated_at.desc())
        .all()
    )
    return [_serialize_addr(a) for a in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_address(
    payload: AddressPayload,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if payload.is_default:
        db.query(CustomerAddress).filter(CustomerAddress.customer_id == customer.id).update({"is_default": False})
    else:
        count = db.query(CustomerAddress).filter(CustomerAddress.customer_id == customer.id).count()
        if count == 0:
            payload.is_default = True

    addr = CustomerAddress(
        customer_id=customer.id,
        **payload.model_dump(),
    )
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return _serialize_addr(addr)


@router.put("/{address_id}")
def update_address(
    address_id: int,
    payload: AddressPayload,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.customer_id == customer.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found.")
    if payload.is_default:
        db.query(CustomerAddress).filter(CustomerAddress.customer_id == customer.id).update({"is_default": False})
    for k, v in payload.model_dump().items():
        setattr(addr, k, v)
    db.commit()
    db.refresh(addr)
    return _serialize_addr(addr)


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(
    address_id: int,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.customer_id == customer.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found.")
    db.delete(addr)
    db.commit()
    return None

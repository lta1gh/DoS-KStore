using System.Security.Claims;
using KStore.Api.Data;
using KStore.Api.DTOs;
using KStore.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KStore.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    public OrdersController(AppDbContext db) { _db = db; }
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> My()
    {
        var orders = await _db.Orders
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .Where(o => o.UserId == UserId)
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new
            {
                o.Id, o.CreatedAt, o.Status, o.PaymentMethod, o.Total,
                Items = o.Items.Select(i => new { i.ProductId, Name = i.Product.Name, i.Quantity, i.Price })
            })
            .ToListAsync();
        return Ok(orders);
    }

    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout(CheckoutDto dto)
    {
        if (dto.PaymentMethod != "Cash" && dto.PaymentMethod != "Card")
            return BadRequest(new { error = "Недопустимый способ оплаты" });

        var cart = await _db.CartItems.Include(c => c.Product)
            .Where(c => c.UserId == UserId).ToListAsync();
        if (!cart.Any()) return BadRequest(new { error = "Корзина пуста" });

        var order = new Order
        {
            UserId = UserId,
            PaymentMethod = dto.PaymentMethod,
            Status = "Created",
            Total = cart.Sum(c => c.Product.Price * c.Quantity),
            Items = cart.Select(c => new OrderItem
            {
                ProductId = c.ProductId,
                Quantity = c.Quantity,
                Price = c.Product.Price
            }).ToList()
        };
        _db.Orders.Add(order);
        _db.CartItems.RemoveRange(cart);
        await _db.SaveChangesAsync();
        return Ok(new { order.Id, order.Total });
    }
}
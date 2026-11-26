using System.Security.Claims;
using KStore.Api.Data;
using KStore.Api.DTOs;
using KStore.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KStore.Api.Controllers;

[ApiController]
[Route("api/cart")]
[Authorize]
public class CartController : ControllerBase
{
    private readonly AppDbContext _db;
    public CartController(AppDbContext db) { _db = db; }
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetCart()
    {
        var items = await _db.CartItems
            .Include(c => c.Product)
            .Where(c => c.UserId == UserId)
            .Select(c => new { c.Id, c.ProductId, c.Quantity, Product = c.Product })
            .ToListAsync();
        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> Add(CartAddDto dto)
    {
        if (dto.Quantity <= 0) return BadRequest();
        var existing = await _db.CartItems
            .FirstOrDefaultAsync(c => c.UserId == UserId && c.ProductId == dto.ProductId);
        if (existing != null) existing.Quantity += dto.Quantity;
        else _db.CartItems.Add(new CartItem { UserId = UserId, ProductId = dto.ProductId, Quantity = dto.Quantity });
        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, CartUpdateDto dto)
    {
        var item = await _db.CartItems.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);
        if (item == null) return NotFound();
        if (dto.Quantity <= 0) _db.CartItems.Remove(item);
        else item.Quantity = dto.Quantity;
        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Remove(int id)
    {
        var item = await _db.CartItems.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);
        if (item == null) return NotFound();
        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();
        return Ok();
    }
}